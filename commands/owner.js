
const fs = require("fs");
const path = require("path");

const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(__dirname, "../data"));
fs.mkdirSync(DATA_DIR, { recursive: true });
const OWNER_ABSOLUTO = (process.env.OWNER_NUMBER || "5493764672185").replace(/\\D/g, "");
const DB_PATH = path.join(DATA_DIR, "owners.json");

function getOwners() {
  if (!fs.existsSync(DB_PATH)) {
    fs.writeFileSync(DB_PATH, JSON.stringify([]));
  }

  return JSON.parse(fs.readFileSync(DB_PATH, "utf8"));
}

function saveOwners(owners) {
  fs.writeFileSync(DB_PATH, JSON.stringify(owners, null, 2));
}

function senderNumbers(msg) {
  const key = msg.key || {};

  return [
    key.participantAlt,
    key.remoteJidAlt,
    key.participant,
    key.remoteJid
  ]
    .filter(Boolean)
    .filter(jid =>
      jid.endsWith("@s.whatsapp.net") ||
      jid.endsWith("@c.us")
    )
    .map(jid =>
      jid.split("@")[0].split(":")[0].replace(/\D/g, "")
    );
}

function isAbsoluteOwner(msg) {
  return senderNumbers(msg).includes(OWNER_ABSOLUTO);
}

function isOwner(msg) {
  const numbers = senderNumbers(msg);

  return (
    numbers.includes(OWNER_ABSOLUTO) ||
    getOwners().some(number => numbers.includes(number))
  );
}

module.exports = {
  isAbsoluteOwner,
  isOwner,

  addowner: {
    description: "Añade un owner",
    category: "owner",
    premium: false,
    execute: async (sock, msg, args) => {
      if (!isAbsoluteOwner(msg)) {
        return sock.sendMessage(msg.key.remoteJid, {
          text: "⛔ Solo el owner absoluto puede usar este comando."
        });
      }

      const target = (args[0] || "").replace(/\D/g, "");

      if (!target || target.length < 8 || target.length > 15) {
        return sock.sendMessage(msg.key.remoteJid, {
          text: "Uso: .addowner 549XXXXXXXXX"
        });
      }

      if (target === OWNER_ABSOLUTO) {
        return sock.sendMessage(msg.key.remoteJid, {
          text: "Ese número ya es el owner absoluto."
        });
      }

      const owners = getOwners();

      if (owners.includes(target)) {
        return sock.sendMessage(msg.key.remoteJid, {
          text: "Ese usuario ya es owner."
        });
      }

      owners.push(target);
      saveOwners(owners);

      return sock.sendMessage(msg.key.remoteJid, {
        text: `♛ ${target} ahora es owner.`
      });
    }
  },

  delowner: {
    description: "Quita un owner",
    category: "owner",
    premium: false,
    execute: async (sock, msg, args) => {
      if (!isAbsoluteOwner(msg)) {
        return sock.sendMessage(msg.key.remoteJid, {
          text: "⛔ Solo el owner absoluto puede usar este comando."
        });
      }

      const target = (args[0] || "").replace(/\D/g, "");

      if (!target || target === OWNER_ABSOLUTO) {
        return sock.sendMessage(msg.key.remoteJid, {
          text: "No puedes quitar al owner absoluto."
        });
      }

      const owners = getOwners();
      const updated = owners.filter(n => n !== target);

      if (updated.length === owners.length) {
        return sock.sendMessage(msg.key.remoteJid, {
          text: "Ese usuario no es owner."
        });
      }

      saveOwners(updated);

      return sock.sendMessage(msg.key.remoteJid, {
        text: `♜ Se retiró el owner ${target}.`
      });
    }
  },

  owners: {
    description: "Lista los owners",
    category: "owner",
    premium: false,
    execute: async (sock, msg) => {
      if (!isAbsoluteOwner(msg)) {
        return sock.sendMessage(msg.key.remoteJid, {
          text: "⛔ Solo el owner absoluto puede ver esta lista."
        });
      }

      const owners = getOwners();

      const list = [
        `♛ OWNER ABSOLUTO: ${OWNER_ABSOLUTO}`,
        ...owners.map((n, i) => `${i + 1}. ${n}`)
      ];

      return sock.sendMessage(msg.key.remoteJid, {
        text: `『 DIEGO BRANDO 』\n\n${list.join("\n")}`
      });
    }
  }
};
