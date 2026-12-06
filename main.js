
const {
  default: makeWASocket,
  useMultiFileAuthState,
  DisconnectReason
} = require("@whiskeysockets/baileys");

const pino = require("pino");
const commands = require("./commands");

const PREFIX = ".";
const BOT_NAME = "DIEGO BRANDO";
const OWNER = "5493764672185";

let reconnecting = false;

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

async function startBot() {
  const { state, saveCreds } =
    await useMultiFileAuthState("session");

  const sock = makeWASocket({
    auth: state,
    logger: pino({ level: "silent" }),
    browser: [BOT_NAME, "Chrome", "1.0.0"]
  });

  sock.ev.on("creds.update", saveCreds);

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
        setTimeout(() => startBot(), 3000);
      } else if (code === DisconnectReason.loggedOut) {
        console.log("Sesión cerrada. Requiere vinculación.");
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

        console.log(
          `[COMANDO] ${commandName} | ${from}`
        );

        const command = commands.getCommand(commandName);

        if (!command || typeof command.execute !== "function") {
          await sock.sendMessage(from, {
            text: `⚠️ El comando .${commandName} no existe.`
          });
          continue;
        }

        console.log(`[EJECUTANDO] .${commandName}`);

        await command.execute(sock, msg, args);

        console.log(`[COMPLETADO] .${commandName}`);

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
