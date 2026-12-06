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
const {
  handleMessage,
  handleGroupParticipantsUpdate
} = require("./lib/messageHandler");

const BOT_NAME = "DIEGO BRANDO";
const PREMIUM_DB = path.join(__dirname, "premium.json");

let reconnectTimer = null;
let isStarting = false;
let pairingPhone = null;
let currentSock = null;

function askPhone() {
  return new Promise(resolve => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });

    rl.question("Introduce tu número con código de país: ", answer => {
      rl.close();
      resolve(answer.replace(/\D/g, ""));
    });
  });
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
  if (isStarting) return;
  isStarting = true;

  try {
    const { state, saveCreds } =
      await useMultiFileAuthState(path.join(__dirname, "session"));

    const sock = makeWASocket({
      auth: state,
      logger: pino({ level: "silent" }),
      browser: [BOT_NAME, "Chrome", "1.0.0"],
      markOnlineOnConnect: false,
      syncFullHistory: false
    });

    currentSock = sock;

    sock.ev.on("creds.update", saveCreds);

    if (!state.creds.registered) {
      if (!pairingPhone) {
        pairingPhone = await askPhone();
      }

      if (!/^\d{8,15}$/.test(pairingPhone)) {
        throw new Error("Número inválido. Incluye el código de país.");
      }

      const code = await sock.requestPairingCode(pairingPhone);

      console.log("\n╔════════════════════════════╗");
      console.log("║   DIEGO BRANDO - CONEXIÓN  ║");
      console.log("╚════════════════════════════╝");
      console.log("\nCÓDIGO: " + code);
      console.log("\nIntroduce el código en WhatsApp.");
    }

    sock.ev.on("connection.update", async update => {
      const { connection, lastDisconnect } = update;

      if (connection === "open") {
        console.log("\n╔══════════════════════════╗");
        console.log("║   DIEGO BRANDO ONLINE    ║");
        console.log("╚══════════════════════════╝");
        console.log("Sistema de comandos conectado.");
        console.log("Prefijos universales activos.");
        console.log("Bienvenidas y despedidas conectadas.");
      }

      if (connection === "close") {
        const code = lastDisconnect?.error?.output?.statusCode;

        currentSock = null;

        if (code === DisconnectReason.loggedOut) {
          console.log("Sesión cerrada. Necesitas vincular nuevamente.");
          return;
        }

        console.log("Conexión perdida. Preparando reconexión...");

        if (!reconnectTimer) {
          reconnectTimer = setTimeout(() => {
            reconnectTimer = null;
            startBot().catch(error => {
              console.error("[RECONEXIÓN]", error);
            });
          }, 3000);
        }
      }
    });

    sock.ev.on("messages.upsert", async ({ messages }) => {
      for (const msg of messages || []) {
        await handleMessage(sock, msg, commands, {
          hasPremium
        });
      }
    });

    sock.ev.on("group-participants.update", async update => {
      await handleGroupParticipantsUpdate(sock, update);
    });

    console.log("Iniciando sistema Diego Brando...");

  } finally {
    isStarting = false;
  }
}

startBot().catch(error => {
  console.error("Error al iniciar el bot:", error);
  process.exitCode = 1;
});
          
