
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const OWNER_ABSOLUTO = "5493764672185";
const DB_PATH = path.join(__dirname, "../premium.json");

function getDatabase() {
  if (!fs.existsSync(DB_PATH)) {
    fs.writeFileSync(DB_PATH, JSON.stringify({
      tokens: {},
      users: {}
    }, null, 2));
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
  const sender = msg.key.participant || msg.key.remoteJid || "";
  return sender.split("@")[0].split(":")[0].replace(/\D/g, "");
}

function isOwner(msg) {
  return senderNumber(msg) === OWNER_ABSOLUTO;
}

function isPremium(msg) {
  const db = getDatabase();
  const number = senderNumber(msg);
  const expiration = db.users[number];

  if (!expiration) return false;

  if (Date.now() > expiration) {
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
      if (!isOwner(msg)) {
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
        text: `♛ TOKEN PREMIUM ♛\n\nCódigo: ${token}\nDuración: ${days} días\n\nCanjéalo con .token ${token}`
      });
    }
  },

  token: {
    description: "Canjea un token premium",
    category: "premium",
    premium: false,
    execute: async (sock, msg, args) => {
      const code = (args[0] || "").toUpperCase();
      const db = getDatabase();

      if (!code || !db.tokens[code]) {
        return sock.sendMessage(msg.key.remoteJid, {
          text: "❌ Token inválido o ya utilizado."
        });
      }

      const number = senderNumber(msg);
      const days = db.tokens[code].days;

      db.users[number] = Date.now() + days * 86400000;
      delete db.tokens[code];

      saveDatabase(db);

      return sock.sendMessage(msg.key.remoteJid, {
        text: `♛ PREMIUM ACTIVADO ♛\n\nDuración: ${days} días.`
      });
    }
  },

  premium: {
    description: "Consulta tu estado premium",
    category: "premium",
    premium: false,
    execute: async (sock, msg) => {
      const active = isPremium(msg);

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
      if (!isOwner(msg)) {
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
      if (!isOwner(msg)) {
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
        text: `♛ USUARIOS PREMIUM ♛\n\n${list.join("\n") || "No hay usuarios premium."}`
      });
    }
  }
};
