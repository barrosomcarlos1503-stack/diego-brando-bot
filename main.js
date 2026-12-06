
const {
  default: makeWASocket,
  useMultiFileAuthState,
  DisconnectReason
} = require("@whiskeysockets/baileys");

const pino = require("pino");
const fs = require("fs");

const PREFIX = ".";
const BOT_NAME = "DIEGO BRANDO";

const OWNER = "5493764672185";

const COMMANDS = {
  menu: "Muestra el menú",
  ping: "Comprueba la velocidad",
  info: "Información del bot",
  owner: "Información del propietario"
};

async function startBot() {
  const { state, saveCreds } =
    await useMultiFileAuthState("session");

  const sock = makeWASocket({
    auth: state,
    logger: pino({ level: "silent" }),
    browser: ["Diego Brando", "Chrome", "1.0.0"]
  });

  sock.ev.on("creds.update", saveCreds);

  sock.ev.on("connection.update", (update) => {
    const { connection, lastDisconnect } = update;

    if (connection === "open") {
      console.log("╔══════════════════════════╗");
      console.log("║   DIEGO BRANDO ONLINE    ║");
      console.log("╚══════════════════════════╝");
    }

    if (connection === "close") {
      const code = lastDisconnect?.error?.output?.statusCode;

      if (code !== DisconnectReason.loggedOut) {
        startBot();
      } else {
        console.log("Sesión cerrada. Requiere vinculación.");
      }
    }
  });

  sock.ev.on("messages.upsert", async ({ messages }) => {
    const msg = messages[0];

    if (!msg.message || msg.key.fromMe) return;

    const from = msg.key.remoteJid;

    const text =
      msg.message.conversation ||
      msg.message.extendedTextMessage?.text ||
      "";

    if (!text.startsWith(PREFIX)) return;

    const args = text.slice(1).trim().split(/\s+/);
    const command = args.shift().toLowerCase();

    console.log(`[COMANDO] ${command} | ${from}`);

    if (command === "menu") {
      const menu = `
╭━━━〔 𝐃𝐈𝐄𝐆𝐎 𝐁𝐑𝐀𝐍𝐃𝐎 〕━━━╮
┃
┃  「 THE WORLD 」
┃
┃  ♛ INFORMACIÓN
┃  ├─ .menu
┃  ├─ .ping
┃  ├─ .info
┃  └─ .owner
┃
┃  ♜ SISTEMA
┃  ├─ Estado: ONLINE
┃  └─ Versión: 1.0.0
┃
╰━━━━━━━━━━━━━━━━━━━━━━╯
     「 THE WORLD IS MINE 」
`;
      await sock.sendMessage(from, { text: menu });
    }

    else if (command === "ping") {
      await sock.sendMessage(from, {
        text: "⚡ DIEGO BRANDO: ONLINE."
      });
    }

    else if (command === "info") {
      await sock.sendMessage(from, {
        text: `『 ${BOT_NAME} 』\nVersión: 1.0.0\nSistema: Baileys`
      });
    }

    else if (command === "owner") {
      await sock.sendMessage(from, {
        text: `Propietario principal:\n+${OWNER}`
      });
    }

    else {
      await sock.sendMessage(from, {
        text: `⚠️ El comando .${command} no existe.`
      });
    }
  });

  console.log("Iniciando sistema Diego Brando...");
}

startBot().catch(console.error);
    
