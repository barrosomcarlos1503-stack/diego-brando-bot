"use strict";

const pino = require("pino");
const { createSession } = require("./sessions");
const { extractText, parseCommand, normalizePhone } = require("./utils");

const activeBots = new Map();
const pendingBots = new Map();

async function startSubBot(number, sendMessage, chat) {
  const cleanNumber = normalizePhone(number);
  if (!cleanNumber) throw new Error("Número inválido. Usa el código de país y entre 8 y 15 dígitos.");
  if (activeBots.has(cleanNumber) || pendingBots.has(cleanNumber)) {
    throw new Error("Este número ya tiene un proceso activo.");
  }

  let sock;
  try {
    const baileys = await import("baileys");
    const makeWASocket = baileys.default || baileys.makeWASocket;
    const { state, saveCreds } = await baileys.useMultiFileAuthState(createSession(cleanNumber));

    sock = makeWASocket({
      auth: state,
      logger: pino({ level: process.env.LOG_LEVEL || "warn" }),
      browser: ["Diego Brando Subbot", "Chrome", "1.0.0"],
      markOnlineOnConnect: false,
      syncFullHistory: false
    });

    pendingBots.set(cleanNumber, sock);
    sock.ev.on("creds.update", saveCreds);

    sock.ev.on("messages.upsert", async ({ messages, type }) => {
      if (type !== "notify") return;
      for (const msg of messages || []) {
        try {
          if (!msg?.message || msg.key?.fromMe) continue;
          const from = msg.key?.remoteJid;
          if (!from || from === "status@broadcast" || from.endsWith("@newsletter")) continue;
          const parsed = parseCommand(extractText(msg), process.env.PREFIX || ".");
          if (!parsed) continue;

          const commands = require("../commands");
          const command = commands.getCommand(parsed.name);
          if (command && typeof command.execute === "function") {
            await command.execute(sock, msg, parsed.args);
          } else {
            await sock.sendMessage(from, { text: `⚠️ El comando .${parsed.name} no existe. Usa .menu.` });
          }
        } catch (error) {
          console.error("[SUBBOT COMMAND]", error?.stack || error);
          await sock.sendMessage(msg.key.remoteJid, { text: "❌ Error al ejecutar el comando." }).catch(() => {});
        }
      }
    });

    sock.ev.on("connection.update", async ({ connection, lastDisconnect }) => {
      if (connection === "open") {
        pendingBots.delete(cleanNumber);
        activeBots.set(cleanNumber, sock);
        console.log(`[SUBBOT] ${cleanNumber} conectado`);
        await sendMessage(chat, { text: `♛ SUB-BOT CONECTADO ♛\nNúmero: ${cleanNumber}` }).catch(console.error);
      }

      if (connection === "close") {
        pendingBots.delete(cleanNumber);
        activeBots.delete(cleanNumber);
        const status = lastDisconnect?.error?.output?.statusCode;
        console.log(`[SUBBOT] ${cleanNumber} desconectado (${status || "sin código"})`);
      }
    });

    if (!state.creds.registered) {
      await new Promise((resolve) => setTimeout(resolve, 3000));
      if (pendingBots.get(cleanNumber) !== sock) throw new Error("La conexión del sub-bot se cerró antes de generar el código.");
      const customCode = (process.env.PAIRING_CODE || "GITHUBUG").replace(/[^a-z0-9]/gi, "").toUpperCase();
      const code = await sock.requestPairingCode(cleanNumber, customCode || undefined);
      await sendMessage(chat, {
        text: `♛ DIEGO BRANDO — SUB-BOT ♛\n\nCódigo de vinculación:\n${String(code).match(/.{1,4}/g)?.join("-") || code}\n\nWhatsApp > Dispositivos vinculados > Vincular con número de teléfono.`
      });
    }

    return sock;
  } catch (error) {
    pendingBots.delete(cleanNumber);
    activeBots.delete(cleanNumber);
    if (sock) await sock.end(error).catch(() => {});
    throw error;
  }
}

function getActiveBots() { return [...activeBots.keys()]; }
function getPendingBots() { return [...pendingBots.keys()]; }

async function stopSubBot(number) {
  const cleanNumber = normalizePhone(number);
  if (!cleanNumber) return false;
  const sock = activeBots.get(cleanNumber) || pendingBots.get(cleanNumber);
  if (!sock) return false;
  activeBots.delete(cleanNumber);
  pendingBots.delete(cleanNumber);
  await sock.end(undefined);
  console.log(`[SUBBOT] ${cleanNumber} detenido`);
  return true;
}

module.exports = { startSubBot, getActiveBots, getPendingBots, stopSubBot };
