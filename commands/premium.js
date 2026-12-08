
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { isAbsoluteOwner } = require("./owner");

const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(__dirname, "../data"));
fs.mkdirSync(DATA_DIR, { recursive: true });
const DB_PATH = path.join(DATA_DIR, "premium.json");

function getDatabase() {
  if (!fs.existsSync(DB_PATH)) {
    fs.writeFileSync(
      DB_PATH,
      JSON.stringify({ tokens: {}, users: {} }, null, 2)
    );
  }

  const db = JSON.parse(fs.readFileSync(DB_PATH, "utf8"));
  db.tokens ||= {};
  db.users ||= {};

  return db;
}

function saveDatabase(db) {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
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

function isPremiumNumber(number) {
  const db = getDatabase();
  const expiration = db.users[number];

  if (!expiration) return false;

  if (expiration <= Date.now()) {
    delete db.users[number];
    saveDatabase(db);
    return false;
  }

  return true;
}

module.exports = {
  generartoken: {
    description: "Genera un token premium",
    category: "premium",
    premium: false,

    execute: async (sock, msg, args) => {
      if (!isAbsoluteOwner(msg)) {
        return sock.sendMessage(msg.key.remoteJid, {
          text: "⛔ Solo el owner absoluto puede generar tokens."
        });
      }

      const days = Number(args[0] || 30);

      if (!Number.isInteger(days) || days < 1 || days > 365) {
        return sock.sendMessage(msg.key.remoteJid, {
          text: "Uso: .generartoken 30\nMáximo: 365 días."
        });
      }

      const token = crypto.randomBytes(6).toString("hex").toUpperCase();
      const db = getDatabase();

      db.tokens[token] = {
        days,
        createdAt: Date.now()
      };

      saveDatabase(db);

      return sock.sendMessage(msg.key.remoteJid, {
        text:
          `♛ TOKEN PREMIUM ♛\n\n` +
          `Código: ${token}\n` +
          `Duración: ${days} días\n\n` +
          `Canjéalo con .token ${token}`
      });
    }
  },

  token: {
    description: "Canjea un token premium",
    category: "premium",
    premium: false,

    execute: async (sock, msg, args) => {
      const code = (args[0] || "").trim().toUpperCase();
      const number = senderNumber(msg);

      if (!number) {
        return sock.sendMessage(msg.key.remoteJid, {
          text: "No pude identificar tu número de WhatsApp."
        });
      }

      const db = getDatabase();

      if (!code || !db.tokens[code]) {
        return sock.sendMessage(msg.key.remoteJid, {
          text: "❌ Token inválido o ya utilizado."
        });
      }

      const days = db.tokens[code].days;
      const currentExpiration = Math.max(
        Date.now(),
        Number(db.users[number]) || 0
      );

      db.users[number] = currentExpiration + days * 86400000;

      delete db.tokens[code];
      saveDatabase(db);

      return sock.sendMessage(msg.key.remoteJid, {
        text: `♛ PREMIUM ACTIVADO ♛\n\nDuración añadida: ${days} días.`
      });
    }
  },

  premium: {
    description: "Consulta tu estado premium",
    category: "premium",
    premium: false,

    execute: async (sock, msg) => {
      const number = senderNumber(msg);
      const active = number && isPremiumNumber(number);

      return sock.sendMessage(msg.key.remoteJid, {
        text: active
          ? "♛ Tu cuenta tiene Premium activo."
          : "Tu cuenta no tiene Premium activo."
      });
    }
  },

  delpremium: {
    description: "Retira el premium de un usuario",
    category: "premium",
    premium: false,

    execute: async (sock, msg, args) => {
      if (!isAbsoluteOwner(msg)) {
        return sock.sendMessage(msg.key.remoteJid, {
          text: "⛔ Solo el owner absoluto puede usar este comando."
        });
      }

      const target = (args[0] || "").replace(/\D/g, "");

      if (!target) {
        return sock.sendMessage(msg.key.remoteJid, {
          text: "Uso: .delpremium 549XXXXXXXXX"
        });
      }

      const db = getDatabase();

      delete db.users[target];
      saveDatabase(db);

      return sock.sendMessage(msg.key.remoteJid, {
        text: `Se retiró el Premium de ${target}.`
      });
    }
  },

  listpremium: {
    description: "Lista usuarios premium",
    category: "premium",
    premium: false,

    execute: async (sock, msg) => {
      if (!isAbsoluteOwner(msg)) {
        return sock.sendMessage(msg.key.remoteJid, {
          text: "⛔ Solo el owner absoluto puede usar este comando."
        });
      }

      const db = getDatabase();

      const users = Object.entries(db.users)
        .filter(([_, expiration]) => expiration > Date.now());

      const list = users.map(([number, expiration], i) =>
        `${i + 1}. ${number} - ${new Date(expiration).toLocaleDateString()}`
      );

      return sock.sendMessage(msg.key.remoteJid, {
        text:
          `♛ USUARIOS PREMIUM ♛\n\n` +
          (list.join("\n") || "No hay usuarios premium.")
      });
    }
  }
};
        
