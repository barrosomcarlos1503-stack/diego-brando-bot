const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { isAbsoluteOwner } = require("./owner");

const DB_PATH = path.join(__dirname, "../premium.json");
const TOKEN_LIFETIME = 24 * 60 * 60 * 1000;
const DAY = 24 * 60 * 60 * 1000;

function getDatabase() {
  if (!fs.existsSync(DB_PATH)) {
    fs.writeFileSync(
      DB_PATH,
      JSON.stringify({ tokens: {}, users: {} }, null, 2),
      "utf8"
    );
  }

  const db = JSON.parse(fs.readFileSync(DB_PATH, "utf8"));

  if (!db || typeof db !== "object" || Array.isArray(db)) {
    throw new Error("La base de datos Premium no es válida.");
  }

  if (!db.tokens || typeof db.tokens !== "object") {
    db.tokens = {};
  }

  if (!db.users || typeof db.users !== "object") {
    db.users = {};
  }

  return db;
}

function saveDatabase(db) {
  const temporaryPath = `${DB_PATH}.tmp`;

  fs.writeFileSync(
    temporaryPath,
    JSON.stringify(db, null, 2),
    "utf8"
  );

  fs.renameSync(temporaryPath, DB_PATH);
}

function senderNumber(msg) {
  const key = msg?.key || {};

  const candidates = [
    key.participantAlt,
    key.remoteJidAlt,
    key.participant,
    key.remoteJid
  ];

  for (const jid of candidates) {
    if (
      typeof jid === "string" &&
      (jid.endsWith("@s.whatsapp.net") ||
       jid.endsWith("@c.us"))
    ) {
      return jid
        .split("@")[0]
        .split(":")[0]
        .replace(/\D/g, "");
    }
  }

  return "";
}

function isPremiumNumber(number) {
  if (!number) return false;

  const db = getDatabase();
  const expiration = Number(db.users[number]);

  if (!Number.isFinite(expiration) || expiration <= Date.now()) {
    if (Object.prototype.hasOwnProperty.call(db.users, number)) {
      delete db.users[number];
      saveDatabase(db);
    }

    return false;
  }

  return true;
}

function getTokenExpiration(tokenData) {
  if (!tokenData || typeof tokenData !== "object") {
    return 0;
  }

  if (Number.isFinite(Number(tokenData.expiresAt))) {
    return Number(tokenData.expiresAt);
  }

  if (Number.isFinite(Number(tokenData.createdAt))) {
    return Number(tokenData.createdAt) + TOKEN_LIFETIME;
  }

  return 0;
}

async function reply(sock, msg, text) {
  return sock.sendMessage(
    msg.key.remoteJid,
    { text },
    { quoted: msg }
  );
}

module.exports = {
  generartoken: {
    description: "Genera un token Premium",
    category: "premium",
    premium: false,

    execute: async (sock, msg, args) => {
      if (!isAbsoluteOwner(msg)) {
        return reply(
          sock,
          msg,
          "⛔ Solo el owner absoluto puede generar tokens."
        );
      }

      const days = Number(args[0] || 30);

      if (!Number.isInteger(days) || days < 1 || days > 365) {
        return reply(
          sock,
          msg,
          "Uso: .generartoken 30\nDuración permitida: 1 a 365 días."
        );
      }

      try {
        const db = getDatabase();
        let token;

        do {
          token = crypto.randomBytes(8).toString("hex").toUpperCase();
        } while (db.tokens[token]);

        const now = Date.now();

        db.tokens[token] = {
          days,
          createdAt: now,
          expiresAt: now + TOKEN_LIFETIME
        };

        saveDatabase(db);

        return reply(
          sock,
          msg,
          [
            "♛ TOKEN PREMIUM ♛",
            "",
            `Código: ${token}`,
            `Duración Premium: ${days} días`,
            "Validez del código: 24 horas",
            "",
            `Canje: .token ${token}`,
            "",
            "♛ DIEGO BRANDO ♛"
          ].join("\n")
        );
      } catch (error) {
        console.error("[PREMIUM TOKEN]", error);

        return reply(sock, msg, "❌ No se pudo generar el token.");
      }
    }
  },

  token: {
    description: "Canjea un token Premium",
    category: "premium",
    premium: false,

    execute: async (sock, msg, args) => {
      const code = String(args[0] || "").trim().toUpperCase();
      const number = senderNumber(msg);

      if (!number) {
        return reply(
          sock,
          msg,
          "No pude identificar tu número de WhatsApp."
        );
      }

      if (!/^[A-F0-9]{16}$/.test(code)) {
        return reply(sock, msg, "❌ Token inválido o ya utilizado.");
      }

      try {
        const db = getDatabase();
        const tokenData = db.tokens[code];

        if (!tokenData) {
          return reply(
            sock,
            msg,
            "❌ Token inválido o ya utilizado."
          );
        }

        const expiresAt = getTokenExpiration(tokenData);

        if (!expiresAt || expiresAt <= Date.now()) {
          delete db.tokens[code];
          saveDatabase(db);

          return reply(
            sock,
            msg,
            "⌛ Este token ha caducado. Solicita uno nuevo."
          );
        }

        const days = Number(tokenData.days);

        if (!Number.isInteger(days) || days < 1 || days > 365) {
          delete db.tokens[code];
          saveDatabase(db);

          return reply(sock, msg, "❌ Este token no es válido.");
        }

        const currentExpiration = Math.max(
          Date.now(),
          Number(db.users[number]) || 0
        );

        db.users[number] = currentExpiration + days * DAY;

        // Un token solo puede utilizarse una vez.
        delete db.tokens[code];

        saveDatabase(db);

        return reply(
          sock,
          msg,
          [
            "♛ PREMIUM ACTIVADO ♛",
            "",
            `Usuario: ${number}`,
            `Días añadidos: ${days}`,
            `Vence: ${new Date(db.users[number]).toLocaleDateString()}`,
            "",
            "¡Gracias por utilizar Diego Brando!"
          ].join("\n")
        );
      } catch (error) {
        console.error("[PREMIUM REDEEM]", error);

        return reply(sock, msg, "❌ No se pudo canjear el token.");
      }
    }
  },

  premium: {
    description: "Consulta tu estado Premium",
    category: "premium",
    premium: false,

    execute: async (sock, msg) => {
      const number = senderNumber(msg);

      if (!number) {
        return reply(sock, msg, "No pude identificar tu número.");
      }

      try {
        const db = getDatabase();
        const expiration = Number(db.users[number]);

        if (!Number.isFinite(expiration) || expiration <= Date.now()) {
          if (db.users[number]) {
            delete db.users[number];
            saveDatabase(db);
          }

          return reply(sock, msg, "Tu cuenta no tiene Premium activo.");
        }

        return reply(
          sock,
          msg,
          [
            "♛ ESTADO PREMIUM ♛",
            "",
            "Estado: ACTIVO",
            `Vence: ${new Date(expiration).toLocaleString()}`,
            "",
            "♛ DIEGO BRANDO ♛"
          ].join("\n")
        );
      } catch (error) {
        console.error("[PREMIUM STATUS]", error);

        return reply(sock, msg, "❌ No se pudo consultar tu estado.");
      }
    }
  },

  delpremium: {
    description: "Retira el Premium de un usuario",
    category: "premium",
    premium: false,

    execute: async (sock, msg, args) => {
      if (!isAbsoluteOwner(msg)) {
        return reply(
          sock,
          msg,
          "⛔ Solo el owner absoluto puede retirar Premium."
        );
      }

      const target = String(args[0] || "").replace(/\D/g, "");

      if (target.length < 8 || target.length > 15) {
        return reply(
          sock,
          msg,
          "Uso: .delpremium 549XXXXXXXXX"
        );
      }

      try {
        const db = getDatabase();

        if (!db.users[target]) {
          return reply(sock, msg, "Ese usuario no tiene Premium registrado.");
        }

        delete db.users[target];
        saveDatabase(db);

        return reply(sock, msg, `Se retiró el Premium de ${target}.`);
      } catch (error) {
        console.error("[PREMIUM DELETE]", error);

        return reply(sock, msg, "❌ No se pudo retirar el Premium.");
      }
    }
  },

  listpremium: {
    description: "Lista usuarios Premium",
    category: "premium",
    premium: false,

    execute: async (sock, msg) => {
      if (!isAbsoluteOwner(msg)) {
        return reply(
          sock,
          msg,
          "⛔ Solo el owner absoluto puede consultar esta lista."
        );
      }

      try {
        const db = getDatabase();
        const now = Date.now();

        const users = Object.entries(db.users)
          .filter(([_, expiration]) =>
            Number.isFinite(Number(expiration)) &&
            Number(expiration) > now
          );

        const lines = users.map(([number, expiration], index) =>
          `${index + 1}. ${number} — ${new Date(Number(expiration)).toLocaleDateString()}`
        );

        return reply(
          sock,
          msg,
          [
            "♛ USUARIOS PREMIUM ♛",
            "",
            `Total: ${users.length}`,
            "",
            lines.join("\n") || "No hay usuarios Premium activos."
          ].join("\n")
        );
      } catch (error) {
        console.error("[PREMIUM LIST]", error);

        return reply(sock, msg, "❌ No se pudo obtener la lista Premium.");
      }
    }
  }
};
        
