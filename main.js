"use strict";

const pino = require("pino");
const fs = require("node:fs");
const path = require("node:path");
const readline = require("node:readline");
const commands = require("./commands");
const { extractText, parseCommand, normalizePhone } = require("./lib/utils");

const PREFIX = process.env.PREFIX || ".";
const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(__dirname, "data"));
const SESSION_DIR = path.resolve(process.env.SESSION_DIR || path.join(DATA_DIR, "session"));
const LOG_LEVEL = process.env.LOG_LEVEL || "info";
const PAIRING_CODE = (process.env.PAIRING_CODE || "GITHUBUG").replace(/[^a-z0-9]/gi, "").toUpperCase();

fs.mkdirSync(SESSION_DIR, { recursive: true });

let reconnectTimer = null;
let starting = false;
let stopping = false;
let socket = null;

function logError(label, error) {
  console.error(`[${label}]`, error?.stack || error?.message || error);
}

async function askPhone() {
  const configured = normalizePhone(process.env.PAIRING_NUMBER || "");
  if (configured) return configured;

  if (!process.stdin.isTTY) {
    throw new Error("Configura PAIRING_NUMBER en Railway o en .env (con código de país, solo dígitos).");
  }

  return new Promise((resolve, reject) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    rl.question("Número de WhatsApp con código de país: ", (answer) => {
      rl.close();
      const number = normalizePhone(answer);
      if (!number) return reject(new Error("Número inválido. Usa entre 8 y 15 dígitos."));
      resolve(number);
    });
  });
}

function scheduleReconnect() {
  if (stopping || reconnectTimer) return;
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    startBot().catch((error) => logError("RECONNECT", error));
  }, 5000);
}

async function startBot() {
  if (starting || stopping) return;
  starting = true;
  let current;

  try {
    const baileys = await import("baileys");
    const makeWASocket = baileys.default || baileys.makeWASocket;
    const useMultiFileAuthState = baileys.useMultiFileAuthState;
    const DisconnectReason = baileys.DisconnectReason;

    if (typeof makeWASocket !== "function" || typeof useMultiFileAuthState !== "function") {
      throw new Error("La instalación de Baileys no expone makeWASocket/useMultiFileAuthState.");
    }

    const { state, saveCreds } = await useMultiFileAuthState(SESSION_DIR);
    current = makeWASocket({
      auth: state,
      logger: pino({ level: LOG_LEVEL }),
      browser: ["Diego Brando", "Chrome", "1.0.0"],
      markOnlineOnConnect: false,
      syncFullHistory: false,
      generateHighQualityLinkPreview: false
    });

    socket = current;
    current.ev.on("creds.update", saveCreds);

    let pairingRequested = false;
    let pairingTimer = null;

    current.ev.on("connection.update", async ({ connection, lastDisconnect }) => {
      if (connection === "open") {
        if (pairingTimer) clearTimeout(pairingTimer);
        console.log("\n╔════════════════════════════════╗");
        console.log("║       DIEGO BRANDO ONLINE      ║");
        console.log("╚════════════════════════════════╝");
        console.log("[WHATSAPP] Sesión conectada correctamente.");
      }

      if (connection === "close") {
        if (pairingTimer) clearTimeout(pairingTimer);
        if (socket === current) socket = null;
        const status = lastDisconnect?.error?.output?.statusCode;
        console.error(`[WHATSAPP] Conexión cerrada. Estado: ${status || "desconocido"}`);

        if (status === DisconnectReason?.loggedOut) {
          console.error("[WHATSAPP] Sesión cerrada desde WhatsApp. Borra la sesión local solo si deseas vincular de nuevo.");
          return;
        }
        scheduleReconnect();
      }
    });

    if (!state.creds.registered) {
      const number = await askPhone();
      if (!/^\d{8,15}$/.test(number)) throw new Error("PAIRING_NUMBER debe contener entre 8 y 15 dígitos.");

      // WhatsApp requiere que el socket termine de inicializarse antes de pedir el código.
      pairingTimer = setTimeout(async () => {
        if (pairingRequested || socket !== current) return;
        pairingRequested = true;
        try {
          const code = await current.requestPairingCode(number, PAIRING_CODE || undefined);
          console.log("\n╔════════════════════════════════╗");
          console.log("║      CÓDIGO DE VINCULACIÓN     ║");
          console.log("╚════════════════════════════════╝");
          console.log(`Número: ${number}`);
          console.log(`Código: ${String(code).match(/.{1,4}/g)?.join("-") || code}`);
          console.log("WhatsApp > Dispositivos vinculados > Vincular con número de teléfono.");
        } catch (error) {
          pairingRequested = false;
          logError("PAIRING", error);
          console.error("[PAIRING] No se pudo generar el código. Revisa el número, la versión de Baileys y el estado de la cuenta.");
        }
      }, 3000);
    }

    current.ev.on("messages.upsert", async ({ messages, type }) => {
      if (type !== "notify") return;

      for (const message of messages || []) {
        try {
          if (!message?.message || message.key?.fromMe) continue;
          const chat = message.key?.remoteJid;
          if (!chat || chat === "status@broadcast" || chat.endsWith("@newsletter")) continue;

          const parsed = parseCommand(extractText(message), PREFIX);
          if (!parsed) continue;

          console.log(`[COMMAND] .${parsed.name} | ${chat}`);
          const command = commands.getCommand(parsed.name);
          if (!command || typeof command.execute !== "function") {
            await current.sendMessage(chat, { text: `⚠️ El comando .${parsed.name} no existe. Usa .menu.` });
            continue;
          }

          await command.execute(current, message, parsed.args);
        } catch (error) {
          logError("COMMAND", error);
          const chat = message?.key?.remoteJid;
          if (chat) await current.sendMessage(chat, { text: "❌ Ocurrió un error al ejecutar el comando." }).catch(() => {});
        }
      }
    });

    console.log("[DIEGO] Módulos y eventos inicializados.");
  } finally {
    starting = false;
  }
}

process.on("SIGINT", () => {
  stopping = true;
  if (reconnectTimer) clearTimeout(reconnectTimer);
  if (socket) socket.end(undefined);
  process.exit(0);
});
process.on("SIGTERM", () => {
  stopping = true;
  if (reconnectTimer) clearTimeout(reconnectTimer);
  if (socket) socket.end(undefined);
  process.exit(0);
});
process.on("unhandledRejection", (error) => logError("UNHANDLED", error));

startBot().catch((error) => {
  logError("FATAL", error);
  process.exitCode = 1;
});
