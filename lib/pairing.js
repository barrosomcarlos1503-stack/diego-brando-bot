
const {
  default: makeWASocket,
  useMultiFileAuthState,
  DisconnectReason
} = require("@whiskeysockets/baileys");

const pino = require("pino");
const { createSession } = require("./sessions");

const activeBots = new Map();
const pendingBots = new Map();

async function startSubBot(number, sendMessage, chat) {
  const cleanNumber = String(number).replace(/\D/g, "");

  if (cleanNumber.length < 8 || cleanNumber.length > 15) {
    throw new Error("Número inválido. Usa el código de país.");
  }

  if (activeBots.has(cleanNumber) || pendingBots.has(cleanNumber)) {
    throw new Error("Este número ya tiene un proceso activo.");
  }

  const sessionPath = createSession(cleanNumber);

  const { state, saveCreds } =
    await useMultiFileAuthState(sessionPath);

  const sock = makeWASocket({
    auth: state,
    logger: pino({ level: "silent" }),
    browser: ["DIEGO BRANDO SUBBOT", "Chrome", "1.0.0"]
  });

  pendingBots.set(cleanNumber, sock);
  sock.ev.on("creds.update", saveCreds);

  sock.ev.on("connection.update", async (update) => {
    const { connection, lastDisconnect } = update;

    if (connection === "open") {
      pendingBots.delete(cleanNumber);
      activeBots.set(cleanNumber, sock);

      console.log(`[SUBBOT] ${cleanNumber} conectado`);

      await sendMessage(chat, {
        text: `♛ SUB-BOT CONECTADO ♛\nNúmero: ${cleanNumber}`
      });
    }

    if (connection === "close") {
      pendingBots.delete(cleanNumber);
      activeBots.delete(cleanNumber);

      const code = lastDisconnect?.error?.output?.statusCode;

      console.log(`[SUBBOT] ${cleanNumber} desconectado (${code || "sin código"})`);
    }
  });

  if (!state.creds.registered) {
    const pairingCode = await sock.requestPairingCode(cleanNumber);

    await sendMessage(chat, {
      text: `♛ DIEGO BRANDO — SUB-BOT ♛\n\nCódigo de vinculación:\n${pairingCode}\n\nIntroduce el código en WhatsApp, en la sección de dispositivos vinculados.`
    });
  }

  return sock;
}

function getActiveBots() {
  return [...activeBots.keys()];
}

function getPendingBots() {
  return [...pendingBots.keys()];
}

async function stopSubBot(number) {
  const cleanNumber = String(number).replace(/\D/g, "");
  const sock = activeBots.get(cleanNumber) || pendingBots.get(cleanNumber);

  if (!sock) return false;

  activeBots.delete(cleanNumber);
  pendingBots.delete(cleanNumber);

  await sock.end(undefined);
  return true;
}

module.exports = {
  startSubBot,
  getActiveBots,
  getPendingBots,
  stopSubBot
};
