const {
  default: makeWASocket,
  useMultiFileAuthState
} = require("@whiskeysockets/baileys");

const pino = require("pino");
const fs = require("fs");
const path = require("path");
const { createSession } = require("./sessions");
const {
  handleMessage,
  handleGroupParticipantsUpdate
} = require("./messageHandler");

const activeBots = new Map();
const pendingBots = new Map();

function hasPremium(msg) {
  try {
    const file = path.join(__dirname, "../premium.json");
    if (!fs.existsSync(file)) return false;

    const db = JSON.parse(fs.readFileSync(file, "utf8"));
    const key = msg.key || {};

    const candidates = [
      key.participantAlt,
      key.remoteJidAlt,
      key.participant,
      key.remoteJid
    ];

    for (const jid of candidates) {
      if (!jid || !jid.includes("@")) continue;

      const number = jid.split("@")[0]
        .split(":")[0].replace(/\D/g, "");

      if (db.users?.[number] > Date.now()) return true;
    }

    return false;
  } catch (error) {
    console.error("[SUBBOT PREMIUM]", error);
    return false;
  }
}

async function startSubBot(number, sendMessage, chat) {
  const cleanNumber = String(number).replace(/\D/g, "");

  if (cleanNumber.length < 8 || cleanNumber.length > 15) {
    throw new Error("Número inválido. Usa el código de país.");
  }

  if (activeBots.has(cleanNumber) || pendingBots.has(cleanNumber)) {
    throw new Error("Este número ya tiene un proceso activo.");
  }

  let sock;

  try {
    const commands = require("../commands");
    const sessionPath = createSession(cleanNumber);

    const { state, saveCreds } =
      await useMultiFileAuthState(sessionPath);

    sock = makeWASocket({
      auth: state,
      logger: pino({ level: "silent" }),
      browser: ["DIEGO BRANDO SUBBOT", "Chrome", "1.0.0"]
    });

    pendingBots.set(cleanNumber, sock);

    sock.ev.on("creds.update", saveCreds);

    sock.ev.on("messages.upsert", async ({ messages, type }) => {
      if (type !== "notify") return;

      for (const msg of messages || []) {
        await handleMessage(sock, msg, commands, {
          hasPremium
        });
      }
    });

    sock.ev.on("group-participants.update", async update => {
      await handleGroupParticipantsUpdate(sock, update);
    });

    sock.ev.on("connection.update", async update => {
      const { connection, lastDisconnect } = update;

      if (connection === "open") {
        pendingBots.delete(cleanNumber);
        activeBots.set(cleanNumber, sock);

        console.log(`[SUBBOT] ${cleanNumber} conectado`);

        await sendMessage(chat, {
          text: `♛ SUB-BOT CONECTADO ♛\nNúmero: ${cleanNumber}`
        }).catch(console.error);
      }

      if (connection === "close") {
        pendingBots.delete(cleanNumber);
        activeBots.delete(cleanNumber);

        const code = lastDisconnect?.error?.output?.statusCode;

        console.log(
          `[SUBBOT] ${cleanNumber} desconectado (${code || "sin código"})`
        );
      }
    });

    if (!state.creds.registered) {
      const pairingCode = await sock.requestPairingCode(cleanNumber);

      await sendMessage(chat, {
        text:
          `♛ DIEGO BRANDO — SUB-BOT ♛\n\n` +
          `Código de vinculación:\n${pairingCode}\n\n` +
          `Introduce el código desde dispositivos vinculados de WhatsApp.`
      });
    }

    return sock;

  } catch (error) {
    pendingBots.delete(cleanNumber);
    activeBots.delete(cleanNumber);

    if (sock) {
      try {
        sock.end(error);
      } catch (closeError) {
        console.error("[SUBBOT CLOSE]", closeError);
      }
    }

    throw error;
  }
}

function getActiveBots() {
  return [...activeBots.keys()];
}

function getPendingBots() {
  return [...pendingBots.keys()];
}

async function stopSubBot(number) {
  const cleanNumber = String(number).replace(/\D/g, "");

  const sock =
    activeBots.get(cleanNumber) ||
    pendingBots.get(cleanNumber);

  if (!sock) return false;

  activeBots.delete(cleanNumber);
  pendingBots.delete(cleanNumber);

  sock.end(undefined);

  console.log(`[SUBBOT] ${cleanNumber} detenido`);

  return true;
}

module.exports = {
  startSubBot,
  getActiveBots,
  getPendingBots,
  stopSubBot
};
  
