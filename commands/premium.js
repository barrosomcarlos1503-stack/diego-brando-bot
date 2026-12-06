
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const OWNER_ABSOLUTO = "5493764672185";

const DB = path.join(__dirname, "../premium.json");

function loadDB() {
  if (!fs.existsSync(DB)) {
    fs.writeFileSync(DB, JSON.stringify({
      tokens: {},
      users: {}
    }, null, 2));
  }

  return JSON.parse(fs.readFileSync(DB, "utf8"));
}

function saveDB(data) {
  fs.writeFileSync(DB, JSON.stringify(data, null, 2));
}

function senderNumber(msg) {
  const sender = msg.key.participant || msg.key.remoteJid;
  return sender.split("@")[0].replace(/\D/g, "");
}

module.exports = {
  generartoken: {
    description: "Genera un token Premium",
    category: "owner",
    premium: false,

    execute: async (sock, msg, args) => {
      if (senderNumber(msg) !== OWNER_ABSOLUTO) {
        return sock.sendMessage(msg.key.remoteJid, {
          text: "⛔ Solo el owner absoluto puede generar tokens."
        });
      }

      const days = Math.max(1, Math.min(365, Number(args[0]) || 30));
      const token = crypto.randomBytes(6).toString("hex").toUpperCase();

      const db = loadDB();

      db.tokens[token] = {
        days,
        createdAt: Date.now(),
        used: false
      };

      saveDB(db);

      await sock.sendMessage(msg.key.remoteJid, {
        text:
`╔══════════════════════════╗
║     ♛ DIEGO BRANDO ♛     ║
╚══════════════════════════╝

✦ TOKEN PREMIUM GENERADO

Código: ${token}
Duración: ${days} días

Canjéalo con:
.token ${token}

「 THE WORLD 」`
      });
    }
  },

  token: {
    description: "Canjea un token Premium",
    category: "premium",
    premium: false,

    execute: async (sock, msg, args) => {
      const code = (args[0] || "").toUpperCase();

      if (!code) {
        return sock.sendMessage(msg.key.remoteJid, {
          text: "Uso: .token CODIGO"
        });
      }

      const db = loadDB();
      const data = db.tokens[code];

      if (!data || data.used) {
        return sock.sendMessage(msg.key.remoteJid, {
          text: "❌ Token inválido o ya utilizado."
        });
      }

      const user = senderNumber(msg);

      db.users[user] = {
        expiresAt: Date.now() + data.days * 86400000
      };

      data.used = true;
      data.redeemedBy = user;
      data.redeemedAt = Date.now();

      saveDB(db);

      await sock.sendMessage(msg.key.remoteJid, {
        text:
`♛ PREMIUM ACTIVADO ♛

Usuario: ${user}
Duración: ${data.days} días

「 DIEGO BRANDO 」`
      });
    }
  },

  premium: {
    description: "Consulta el estado Premium",
    category: "premium",
    premium: false,

    execute: async (sock, msg) => {
      const db = loadDB();
      const user = senderNumber(msg);
      const data = db.users[user];

      const active = data && data.expiresAt > Date.now();

      await sock.sendMessage(msg.key.remoteJid, {
        text: active
          ? `♛ PREMIUM ACTIVO\nVence: ${new Date(data.expiresAt).toLocaleString()}`
          : "No tienes Premium activo."
      });
    }
  },

  delpremium: {
    description: "Retira el Premium",
    category: "owner",
    premium: false,

    execute: async (sock, msg, args) => {
      if (senderNumber(msg) !== OWNER_ABSOLUTO) {
        return sock.sendMessage(msg.key.remoteJid, {
          text: "⛔ Solo el owner absoluto puede usarlo."
        });
      }

      const target = (args[0] || "").replace(/\D/g, "");

      if (!target) {
        return sock.sendMessage(msg.key.remoteJid, {
          text: "Uso: .delpremium NUMERO"
        });
      }

      const db = loadDB();

      if (!db.users[target]) {
        return sock.sendMessage(msg.key.remoteJid, {
          text: "Ese usuario no tiene registro Premium."
        });
      }

      delete db.users[target];
      saveDB(db);

      await sock.sendMessage(msg.key.remoteJid, {
        text: `Premium retirado de ${target}.`
      });
    }
  },

  listpremium: {
    description: "Lista usuarios Premium",
    category: "owner",
    premium: false,

    execute: async (sock, msg) => {
      if (senderNumber(msg) !== OWNER_ABSOLUTO) {
        return sock.sendMessage(msg.key.remoteJid, {
          text: "⛔ Acceso exclusivo del owner absoluto."
        });
      }

      const db = loadDB();

      const users = Object.entries(db.users)
        .filter(([_, data]) => data.expiresAt > Date.now());

      const list = users.length
        ? users.map(([number, data]) =>
            `${number} — vence ${new Date(data.expiresAt).toLocaleDateString()}`
          ).join("\n")
        : "No hay usuarios Premium activos.";

      await sock.sendMessage(msg.key.remoteJid, {
        text: `♛ LISTA PREMIUM\n\n${list}`
      });
    }
  }
};
        
