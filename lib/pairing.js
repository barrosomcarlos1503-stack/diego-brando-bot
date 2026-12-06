const {
  default: makeWASocket,
  useMultiFileAuthState,
  DisconnectReason
} = require("@whiskeysockets/baileys");

const pino = require("pino");
const fs = require("fs");
const path = require("path");

const { createSession } = require("./sessions");
const { listSubBots } = require("./subbots");
const { isAbsoluteOwner } = require("../commands/owner");

const {
  handleMessage,
  handleGroupParticipantsUpdate
} = require("./messageHandler");

const OWNER_DB = path.join(__dirname, "../subbotOwners.json");
const PREMIUM_DB = path.join(__dirname, "../premium.json");

const activeBots = new Map();
const pendingBots = new Map();
const reconnectTimers = new Map();
const stoppedBots = new Set();

const RECONNECT_DELAY = 5000;

function readOwners() {
  try {
    if (!fs.existsSync(OWNER_DB)) {
      fs.writeFileSync(OWNER_DB, "{}", "utf8");
    }

    const data = JSON.parse(fs.readFileSync(OWNER_DB, "utf8"));

    return data && typeof data === "object" && !Array.isArray(data)
      ? data
      : {};
  } catch (error) {
    console.error("[SUBBOT OWNERS]", error);
    return {};
  }
}

function saveOwners(data) {
  const temporaryPath = `${OWNER_DB}.tmp`;

  fs.writeFileSync(
    temporaryPath,
    JSON.stringify(data, null, 2),
    "utf8"
  );

  fs.renameSync(temporaryPath, OWNER_DB);
}

function getSubBotOwner(number) {
  const owners = readOwners();
  return String(owners[number] || "").replace(/\D/g, "");
}

function setSubBotOwner(number, ownerNumber) {
  const cleanNumber = String(number).replace(/\D/g, "");
  const cleanOwner = String(ownerNumber).replace(/\D/g, "");

  if (!/^\d{8,15}$/.test(cleanNumber)) {
    throw new Error("Número del subbot inválido.");
  }

  if (!/^\d{8,15}$/.test(cleanOwner)) {
    throw new Error("Número del dueño inválido.");
  }

  const owners = readOwners();
  owners[cleanNumber] = cleanOwner;
  saveOwners(owners);
}

function senderNumbers(msg) {
  const key = msg?.key || {};

  return [
    key.participantAlt,
    key.remoteJidAlt,
    key.participant,
    key.remoteJid
  ]
    .filter(jid => typeof jid === "string")
    .filter(jid =>
      jid.endsWith("@s.whatsapp.net") ||
      jid.endsWith("@c.us")
    )
    .map(jid =>
      jid.split("@")[0].split(":")[0].replace(/\D/g, "")
    )
    .filter(Boolean);
}

function isSubBotOwner(msg, subBotNumber) {
  const ownerNumber = getSubBotOwner(subBotNumber);

  if (!ownerNumber) return false;

  return senderNumbers(msg).includes(ownerNumber);
}

function hasPremium(msg) {
  try {
    if (!fs.existsSync(PREMIUM_DB)) return false;

    const db = JSON.parse(
      fs.readFileSync(PREMIUM_DB, "utf8")
    );

    for (const number of senderNumbers(msg)) {
      const expiration = Number(db.users?.[number]);

      if (Number.isFinite(expiration) && expiration > Date.now()) {
        return true;
      }
    }

    return false;
  } catch (error) {
    console.error("[SUBBOT PREMIUM]", error);
    return false;
  }
}

function clearReconnect(number) {
  const timer = reconnectTimers.get(number);

  if (timer) {
    clearTimeout(timer);
    reconnectTimers.delete(number);
  }
}

function scheduleReconnect(number) {
  if (stoppedBots.has(number)) return;
  if (reconnectTimers.has(number)) return;

  const timer = setTimeout(() => {
    reconnectTimers.delete(number);

    connectSubBot(number, null, null, true)
      .catch(error => {
        console.error(`[SUBBOT RECONNECT ${number}]`, error);
        scheduleReconnect(number);
      });
  }, RECONNECT_DELAY);

  reconnectTimers.set(number, timer);
}

async function connectSubBot(
  number,
  sendMessage,
  chat,
  restoring = false
) {
  const cleanNumber = String(number).replace(/\D/g, "");

  if (!/^\d{8,15}$/.test(cleanNumber)) {
    throw new Error("Número inválido.");
  }

  if (
    activeBots.has(cleanNumber) ||
    pendingBots.has(cleanNumber)
  ) {
    throw new Error("Este número ya tiene un proceso activo.");
  }

  clearReconnect(cleanNumber);

  let sock;

  try {
    const commands = require("../commands");
    const sessionPath = createSession(cleanNumber);

    const { state, saveCreds } =
      await useMultiFileAuthState(sessionPath);

    if (restoring && !state.creds.registered) {
      console.log(`[SUBBOT] ${cleanNumber}: sesión sin vincular.`);
      return null;
    }

    sock = makeWASocket({
      auth: state,
      logger: pino({ level: "silent" }),
      browser: ["DIEGO BRANDO SUBBOT", "Chrome", "1.0.0"],
      markOnlineOnConnect: false,
      syncFullHistory: false
    });

    pendingBots.set(cleanNumber, sock);

    sock.ev.on("creds.update", saveCreds);

    sock.ev.on("messages.upsert", async ({ messages, type }) => {
      if (type !== "notify") return;

      for (const msg of messages || []) {
        try {
          const subOwner = currentMsg =>
            isSubBotOwner(currentMsg, cleanNumber) &&
            hasPremium(currentMsg);

          const ownerOfThisBot = currentMsg =>
            isSubBotOwner(currentMsg, cleanNumber);

          await handleMessage(sock, msg, commands, {
            hasPremium: currentMsg =>
              ownerOfThisBot(currentMsg) &&
              hasPremium(currentMsg),

            isAbsoluteOwner,
            isSubBotOwner: subOwner,
            subBotNumber: cleanNumber
          });

        } catch (error) {
          console.error("[SUBBOT MESSAGE]", error);
        }
      }
    });

    sock.ev.on("group-participants.update", async update => {
      try {
        await handleGroupParticipantsUpdate(sock, update);
      } catch (error) {
        console.error("[SUBBOT GROUP]", error);
      }
    });

    sock.ev.on("connection.update", async update => {
      const { connection, lastDisconnect } = update;

      if (connection === "open") {
        pendingBots.delete(cleanNumber);
        activeBots.set(cleanNumber, sock);
        stoppedBots.delete(cleanNumber);

        console.log(`[SUBBOT] ${cleanNumber} conectado.`);
        console.log(
          `[SUBBOT OWNER] ${getSubBotOwner(cleanNumber) || "Sin dueño registrado"}`
        );

        if (sendMessage && chat) {
          await sendMessage(chat, {
            text:
              `♛ SUB-BOT CONECTADO ♛\n` +
              `Número: ${cleanNumber}\n` +
              `Dueño: ${getSubBotOwner(cleanNumber) || "No registrado"}`
          }).catch(console.error);
        }
      }

      if (connection === "close") {
        if (activeBots.get(cleanNumber) === sock) {
          activeBots.delete(cleanNumber);
        }

        if (pendingBots.get(cleanNumber) === sock) {
          pendingBots.delete(cleanNumber);
        }

        const code = lastDisconnect?.error?.output?.statusCode;
        const loggedOut = code === DisconnectReason.loggedOut;

        console.log(
          `[SUBBOT] ${cleanNumber} desconectado (${code || "sin código"}).`
        );

        if (loggedOut) {
          stoppedBots.add(cleanNumber);
          console.log(
            `[SUBBOT] ${cleanNumber} necesita vincularse otra vez.`
          );
          return;
        }

        scheduleReconnect(cleanNumber);
      }
    });

    if (!state.creds.registered) {
      if (restoring) {
        pendingBots.delete(cleanNumber);
        sock.end(undefined);
        return null;
      }

      const pairingCode = await sock.requestPairingCode(cleanNumber);

      if (sendMessage && chat) {
        await sendMessage(chat, {
          text:
            `♛ DIEGO BRANDO — SUB-BOT ♛\n\n` +
            `Código de vinculación:\n${pairingCode}\n\n` +
            `Introduce el código en WhatsApp, en dispositivos vinculados.`
        });
      }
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

async function startSubBot(number, ownerNumber, sendMessage, chat) {
  const cleanNumber = String(number).replace(/\D/g, "");
  const cleanOwner = String(ownerNumber).replace(/\D/g, "");

  if (!/^\d{8,15}$/.test(cleanNumber)) {
    throw new Error("Número del subbot inválido.");
  }

  if (!/^\d{8,15}$/.test(cleanOwner)) {
    throw new Error("Número del dueño inválido.");
  }

  if (cleanNumber !== cleanOwner) {
    throw new Error(
      "El subbot debe vincular el mismo número de su dueño."
    );
  }

  setSubBotOwner(cleanNumber, cleanOwner);
  stoppedBots.delete(cleanNumber);

  return connectSubBot(
    cleanNumber,
    sendMessage,
    chat,
    false
  );
}

async function restoreSubBots() {
  let numbers;

  try {
    numbers = listSubBots();
  } catch (error) {
    console.error("[SUBBOT RESTORE]", error);
    return;
  }

  console.log(
    `[SUBBOT RESTORE] Sesiones encontradas: ${numbers.length}`
  );

  for (const number of numbers) {
    try {
      if (!/^\d{8,15}$/.test(number)) continue;

      if (
        activeBots.has(number) ||
        pendingBots.has(number)
      ) {
        continue;
      }

      await connectSubBot(number, null, null, true);
      await new Promise(resolve => setTimeout(resolve, 1000));

    } catch (error) {
      console.error(`[SUBBOT RESTORE ${number}]`, error);
    }
  }

  console.log("[SUBBOT RESTORE] Restauración iniciada.");
}

function getActiveBots() {
  return [...activeBots.keys()];
}

function getPendingBots() {
  return [...pendingBots.keys()];
}

async function stopSubBot(number) {
  const cleanNumber = String(number).replace(/\D/g, "");

  stoppedBots.add(cleanNumber);
  clearReconnect(cleanNumber);

  const sock =
    activeBots.get(cleanNumber) ||
    pendingBots.get(cleanNumber);

  if (!sock) return false;

  activeBots.delete(cleanNumber);
  pendingBots.delete(cleanNumber);

  sock.end(undefined);

  console.log(`[SUBBOT] ${cleanNumber} detenido.`);

  return true;
}

module.exports = {
  startSubBot,
  getActiveBots,
  getPendingBots,
  stopSubBot,
  restoreSubBots,
  getSubBotOwner,
  isSubBotOwner
};
  
