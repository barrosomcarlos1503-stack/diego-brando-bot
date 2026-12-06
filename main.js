const {
  default: makeWASocket,
  useMultiFileAuthState,
  DisconnectReason
} = require("@whiskeysockets/baileys");

const pino = require("pino");
const fs = require("fs");
const path = require("path");
const readline = require("readline");

const commands = require("./commands");

const PREFIX = ".";
const BOT_NAME = "DIEGO BRANDO";
const PREMIUM_DB = path.join(__dirname, "premium.json");

let reconnecting = false;
let pairingPhone = null;

function askPhone() {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });

    rl.question("Introduce tu número con código de país: ", (answer) => {
      rl.close();
      resolve(answer.replace(/\D/g, ""));
    });
  });
}

function getText(message) {
  const msg = message.message || {};

  return (
    msg.conversation ||
    msg.extendedTextMessage?.text ||
    msg.imageMessage?.caption ||
    msg.videoMessage?.caption ||
    ""
  );
}

function senderNumber(msg) {
  const key = msg.key || {};

  const candidates = [
    key.participantAlt,
    key.remoteJidAlt,
    key.participant,
    key.remoteJid
  ];

  for (const jid of candidates) {
    if (
      jid &&
      (jid.endsWith("@s.whatsapp.net") ||
       jid.endsWith("@c.us"))
    ) {
      return jid.split("@")[0].split(":")[0].replace(/\D/g, "");
    }
  }

  return "";
}

function hasPremium(msg) {
  try {
    if (!fs.existsSync(PREMIUM_DB)) return false;

    const db = JSON.parse(
      fs.readFileSync(PREMIUM_DB, "utf8")
    );

    const expiration = db.users?.[senderNumber(msg)];

    return Boolean(expiration && expiration > Date.now());
  } catch (error) {
    console.error("[PREMIUM DB]", error);
    return false;
  }
}

async function startBot() {
  const { state, saveCreds } =
    await useMultiFileAuthState("session");

  const sock = makeWASocket({
    auth: state,
    logger: pino({ level: "silent" }),
    browser: [BOT_NAME, "Chrome", "1.0.0"]
  });

  sock.ev.on("creds.update", saveCreds);

  if (!state.creds.registered) {
    if (!pairingPhone) {
      pairingPhone = await askPhone();
    }

    if (!/^\d{8,15}$/.test(pairingPhone)) {
      throw new Error("Número inválido. Usa código de país y número.");
    }

    const code = await sock.requestPairingCode(pairingPhone);

    console.log("\n╔══════════════════════════╗");
    console.log("║   CÓDIGO DE VINCULACIÓN  ║");
    console.log("╚══════════════════════════╝");
    console.log("\nCÓDIGO: " + code);
    console.log("\nIntroduce este código en WhatsApp.");
  }

  sock.ev.on("connection.update", async (update) => {
    const { connection, lastDisconnect } = update;

    if (connection === "open") {
      reconnecting = false;

      console.log("╔══════════════════════════╗");
      console.log("║   DIEGO BRANDO ONLINE    ║");
      console.log("╚══════════════════════════╝");
      console.log("Sistema de comandos conectado.");
    }

    if (connection === "close") {
      const code = lastDisconnect?.error?.output?.statusCode;

      if (code !== DisconnectReason.loggedOut && !reconnecting) {
        reconnecting = true;
        console.log("Conexión perdida. Reconectando...");

        setTimeout(() => {
          startBot().catch(console.error);
        }, 3000);
      } else if (code === DisconnectReason.loggedOut) {
        console.log("Sesión cerrada. Requiere nueva vinculación.");
      }
    }
  });

  sock.ev.on("messages.upsert", async ({ messages }) => {
    for (const msg of messages) {
      try {
        if (!msg.message || msg.key.fromMe) continue;

        const from = msg.key.remoteJid;

        if (!from || from === "status@broadcast") continue;

        const text = getText(msg).trim();

        if (!text.startsWith(PREFIX)) continue;

        const parts = text.slice(PREFIX.length).trim().split(/\s+/);
        const commandName = (parts.shift() || "").toLowerCase();
        const args = parts;

        if (!commandName) continue;

        console.log(`[COMANDO] ${commandName} | ${from}`);

        const command = commands.getCommand(commandName);

        if (!command || typeof command.execute !== "function") {
          await sock.sendMessage(from, {
            text: `⚠️ El comando .${commandName} no existe.`
          });
          continue;
        }

        if (command.premium && !hasPremium(msg)) {
          await sock.sendMessage(from, {
            text: "♛ Este comando es exclusivo para usuarios Premium.\n\nUsa .premium para consultar tu estado."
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

  console.log("Iniciando sistema Diego Brando...");
}

startBot().catch(error => {
  console.error("Error al iniciar el bot:", error);
});
