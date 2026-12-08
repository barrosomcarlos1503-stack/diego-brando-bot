const pino = require("pino");
const fs = require("fs");
const path = require("path");
const readline = require("readline");

const commands = require("./commands");

const PREFIX = process.env.PREFIX || ".";
const BOT_NAME = "DIEGO BRANDO";
const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(__dirname, "data"));
const SESSION_DIR = path.resolve(process.env.SESSION_DIR || path.join(DATA_DIR, "session"));

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(SESSION_DIR, { recursive: true });

let reconnectTimer = null;
let isStarting = false;
let currentSocket = null;

function askPhone() {
  if (process.env.PAIRING_NUMBER) {
    return Promise.resolve(process.env.PAIRING_NUMBER.replace(/\D/g, ""));
  }

  if (!process.stdin.isTTY) {
    return Promise.reject(new Error(
      "Falta configurar PAIRING_NUMBER en las variables de entorno o ejecutarlo desde una terminal."
    ));
  }

  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    rl.question("Introduce tu número con código de país: ", (answer) => {
      rl.close();
      resolve(answer.replace(/\D/g, ""));
    });
  });
}

function getText(message) {
  const msg = message.message || {};
  const ephemeral = msg.ephemeralMessage?.message || {};
  const viewOnce = msg.viewOnceMessage?.message || msg.viewOnceMessageV2?.message || {};
  const content = { ...msg, ...ephemeral, ...viewOnce };

  return (
    content.conversation ||
    content.extendedTextMessage?.text ||
    content.imageMessage?.caption ||
    content.videoMessage?.caption ||
    content.documentMessage?.caption ||
    ""
  );
}

async function startBot() {
  if (isStarting) return;
  isStarting = true;

  try {
    // Baileys 7.x is ESM; dynamic import keeps the bot's command modules CommonJS.
    const baileys = await import("baileys");
    const makeWASocket = baileys.default || baileys.makeWASocket;
    const useMultiFileAuthState = baileys.useMultiFileAuthState;
    const DisconnectReason = baileys.DisconnectReason;

    const { state, saveCreds } = await useMultiFileAuthState(SESSION_DIR);
    const sock = makeWASocket({
      auth: state,
      logger: pino({ level: process.env.LOG_LEVEL || "info" }),
      browser: ["Ubuntu", "Chrome", "20.0.04"],
      markOnlineOnConnect: false,
      syncFullHistory: false
    });

    currentSocket = sock;
    sock.ev.on("creds.update", saveCreds);

    let pairingPhone = null;
    let pairingCodeRequested = false;

    if (!state.creds.registered) {
      pairingPhone = await askPhone();
      if (!/^\\d{8,15}$/.test(pairingPhone)) {
        throw new Error("PAIRING_NUMBER inválido. Usa código de país y número, solo dígitos.");
      }
    }

    sock.ev.on("connection.update", async (update) => {
      const { connection, lastDisconnect, qr } = update;

      // Solicitar el código solo cuando WhatsApp/Baileys ya inició el flujo de emparejamiento.
      if (qr && pairingPhone && !state.creds.registered && !pairingCodeRequested) {
        pairingCodeRequested = true;
        try {
          const code = await sock.requestPairingCode(pairingPhone);
          console.log("\\n╔══════════════════════════╗");
          console.log("║   CÓDIGO DE VINCULACIÓN  ║");
          console.log("╚══════════════════════════╝");
          console.log(`CÓDIGO: ${code}`);
          console.log("En WhatsApp: Dispositivos vinculados > Vincular un dispositivo > Vincular con número de teléfono.");
        } catch (error) {
          pairingCodeRequested = false;
          console.error("[PAIRING] WhatsApp rechazó la solicitud del código:", error?.message || error);
        }
      }

      if (connection === "open") {
        console.log("╔══════════════════════════╗");
        console.log("║   DIEGO BRANDO ONLINE    ║");
        console.log("╚══════════════════════════╝");
        console.log("[WHATSAPP] Conexión establecida.");
      }

      if (connection === "close") {
        currentSocket = null;
        const code = lastDisconnect?.error?.output?.statusCode;
        console.log(`[WHATSAPP] Conexión cerrada. Código: ${code || "desconocido"}`);

        if (code !== DisconnectReason.loggedOut && !reconnectTimer) {
          reconnectTimer = setTimeout(() => {
            reconnectTimer = null;
            startBot().catch((error) => console.error("[RECONNECT]", error));
          }, 5000);
        } else if (code === DisconnectReason.loggedOut) {
          console.error("[WHATSAPP] La sesión fue cerrada. Requiere una nueva vinculación.");
        }
      }
    });

    sock.ev.on("messages.upsert", async ({ messages, type }) => {
      if (type !== "notify") return;

      for (const msg of messages) {
        try {
          if (!msg.message || msg.key.fromMe) continue;
          const from = msg.key.remoteJid;
          if (!from || from === "status@broadcast" || from.endsWith("@newsletter")) continue;

          const text = getText(msg).trim();
          if (!text.startsWith(PREFIX)) continue;

          const parts = text.slice(PREFIX.length).trim().split(/\s+/);
          const commandName = (parts.shift() || "").toLowerCase();
          const args = parts;
          if (!commandName) continue;

          console.log(`[COMANDO] ${commandName} | ${from}`);
          const command = commands.getCommand(commandName);

          if (!command || typeof command.execute !== "function") {
            await sock.sendMessage(from, { text: `⚠️ El comando .${commandName} no existe.` });
            continue;
          }

          await command.execute(sock, msg, args);
        } catch (error) {
          console.error("[ERROR DE COMANDO]", error);
          await sock.sendMessage(msg.key.remoteJid, {
            text: "❌ Ocurrió un error al ejecutar el comando."
          }).catch(() => {});
        }
      }
    });

    console.log("[DIEGO] Sistema de comandos iniciado.");
  } finally {
    isStarting = false;
  }
}

startBot().catch((error) => {
  console.error("[FATAL] Error al iniciar Diego:", error);
  process.exit(1);
});
