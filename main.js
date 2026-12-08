const pino = require("pino");
const fs = require("fs");
const path = require("path");
const http = require("http");
const readline = require("readline");

const commands = require("./commands");

const PREFIX = process.env.PREFIX || ".";
const BOT_NAME = "DIEGO BRANDO";
const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(__dirname, "data"));
const SESSION_DIR = path.resolve(process.env.SESSION_DIR || path.join(DATA_DIR, "session"));
const PREMIUM_DB = path.join(DATA_DIR, "premium.json");

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(SESSION_DIR, { recursive: true });

let reconnectTimer = null;
let isStarting = false;
let currentSocket = null;

function startHealthServer() {
  const port = Number(process.env.PORT || 3000);
  const server = http.createServer((req, res) => {
    if (req.url === "/health" || req.url === "/") {
      res.writeHead(200, { "content-type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({
        status: "ok",
        bot: BOT_NAME,
        whatsapp: currentSocket?.user ? "connected" : "connecting"
      }));
      return;
    }
    res.writeHead(404);
    res.end("Not found");
  });

  server.listen(port, "0.0.0.0", () => {
    console.log(`[HTTP] Health server listening on port ${port}`);
  });
}

function askPhone() {
  if (process.env.PAIRING_NUMBER) {
    return Promise.resolve(process.env.PAIRING_NUMBER.replace(/\\D/g, ""));
  }

  if (!process.stdin.isTTY) {
    return Promise.reject(new Error(
      "Falta configurar PAIRING_NUMBER en las variables de entorno de Railway."
    ));
  }

  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    rl.question("Introduce tu número con código de país: ", (answer) => {
      rl.close();
      resolve(answer.replace(/\\D/g, ""));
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

function senderNumber(msg) {
  const key = msg.key || {};
  const candidates = [key.participantAlt, key.remoteJidAlt, key.participant, key.remoteJid];

  for (const jid of candidates) {
    if (jid && (jid.endsWith("@s.whatsapp.net") || jid.endsWith("@c.us"))) {
      return jid.split("@")[0].split(":")[0].replace(/\\D/g, "");
    }
  }
  return "";
}

function hasPremium(msg) {
  try {
    if (!fs.existsSync(PREMIUM_DB)) return false;
    const db = JSON.parse(fs.readFileSync(PREMIUM_DB, "utf8"));
    const expiration = db.users?.[senderNumber(msg)];
    return Boolean(expiration && expiration > Date.now());
  } catch (error) {
    console.error("[PREMIUM DB]", error);
    return false;
  }
}

async function startBot() {
  if (isStarting) return;
  isStarting = true;

  try {
    // Baileys 7.x is ESM; dynamic import keeps the bot's command modules CommonJS.
    const baileys = await import("@whiskeysockets/baileys");
    const makeWASocket = baileys.default || baileys.makeWASocket;
    const useMultiFileAuthState = baileys.useMultiFileAuthState;
    const DisconnectReason = baileys.DisconnectReason;

    const { state, saveCreds } = await useMultiFileAuthState(SESSION_DIR);
    const sock = makeWASocket({
      auth: state,
      logger: pino({ level: process.env.LOG_LEVEL || "info" }),
      browser: [BOT_NAME, "Chrome", "1.0.0"],
      markOnlineOnConnect: false,
      syncFullHistory: false
    });

    currentSocket = sock;
    sock.ev.on("creds.update", saveCreds);

    sock.ev.on("connection.update", async (update) => {
      const { connection, lastDisconnect } = update;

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

    if (!state.creds.registered) {
      const pairingPhone = await askPhone();
      if (!/^\\d{8,15}$/.test(pairingPhone)) {
        throw new Error("PAIRING_NUMBER inválido. Usa código de país y número, solo dígitos.");
      }

      const code = await sock.requestPairingCode(pairingPhone);
      console.log("\\n╔══════════════════════════╗");
      console.log("║   CÓDIGO DE VINCULACIÓN  ║");
      console.log("╚══════════════════════════╝");
      console.log(`CÓDIGO: ${code}`);
      console.log("Abre WhatsApp > Dispositivos vinculados > Vincular con número de teléfono.");
    }

    sock.ev.on("messages.upsert", async ({ messages, type }) => {
      if (type !== "notify") return;

      for (const msg of messages) {
        try {
          if (!msg.message || msg.key.fromMe) continue;
          const from = msg.key.remoteJid;
          if (!from || from === "status@broadcast" || from.endsWith("@newsletter")) continue;

          const text = getText(msg).trim();
          if (!text.startsWith(PREFIX)) continue;

          const parts = text.slice(PREFIX.length).trim().split(/\\s+/);
          const commandName = (parts.shift() || "").toLowerCase();
          const args = parts;
          if (!commandName) continue;

          console.log(`[COMANDO] ${commandName} | ${from}`);
          const command = commands.getCommand(commandName);

          if (!command || typeof command.execute !== "function") {
            await sock.sendMessage(from, { text: `⚠️ El comando .${commandName} no existe.` });
            continue;
          }

          if (command.premium && !hasPremium(msg)) {
            await sock.sendMessage(from, {
              text: "♛ Este comando es exclusivo para usuarios Premium.\\n\\nUsa .premium para consultar tu estado."
            });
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

startHealthServer();
startBot().catch((error) => {
  console.error("[FATAL] Error al iniciar Diego:", error);
  process.exitCode = 1;
});
