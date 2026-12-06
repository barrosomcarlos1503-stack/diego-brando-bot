
const {
  default: makeWASocket,
  useMultiFileAuthState,
  DisconnectReason
} = require("@whiskeysockets/baileys");

const pino = require("pino");
const {
  createSession
} = require("./sessions");

const activeBots = new Map();

async function startSubBot(number, sendMessage, chat) {
  const cleanNumber = String(number).replace(/\D/g, "");

  if (cleanNumber.length < 8) {
    throw new Error("Número inválido");
  }

  if (activeBots.has(cleanNumber)) {
    throw new Error("Este sub-bot ya está conectado");
  }

  const sessionPath = createSession(cleanNumber);

  const { state, saveCreds } =
    await useMultiFileAuthState(sessionPath);

  const sock = makeWASocket({
    auth: state,
    logger: pino({ level: "silent" }),
    browser: ["DIEGO BRANDO SUBBOT", "Chrome", "1.0.0"]
  });

  activeBots.set(cleanNumber, sock);

  sock.ev.on("creds.update", saveCreds);

  sock.ev.on("connection.update", async (update) => {
    const { connection, lastDisconnect } = update;

    if (connection === "open") {
      console.log(`[SUBBOT] ${cleanNumber} conectado`);
      await sendMessage(chat, {
        text: `♛ Sub-bot ${cleanNumber} conectado correctamente.`
      });
    }

    if (connection === "close") {
      activeBots.delete(cleanNumber);

      const code = lastDisconnect?.error?.output?.statusCode;

      if (code !== DisconnectReason.loggedOut) {
        console.log(`[SUBBOT] ${cleanNumber} desconectado`);
      }
    }
  });

  return sock;
}

function getActiveBots() {
  return [...activeBots.keys()];
}

async function stopSubBot(number) {
  const cleanNumber = String(number).replace(/\D/g, "");
  const sock = activeBots.get(cleanNumber);

  if (!sock) return false;

  activeBots.delete(cleanNumber);

  await sock.logout().catch(() => {});
  return true;
}

module.exports = {
  startSubBot,
  getActiveBots,
  stopSubBot
};
