
const fs = require("fs");
const path = require("path");

const OWNER_ABSOLUTO = "5493764672185";
const DB_PATH = path.join(__dirname, "../owners.json");

function getOwners() {
  if (!fs.existsSync(DB_PATH)) {
    fs.writeFileSync(DB_PATH, JSON.stringify([]));
  }
  return JSON.parse(fs.readFileSync(DB_PATH, "utf8"));
}

function saveOwners(owners) {
  fs.writeFileSync(DB_PATH, JSON.stringify(owners, null, 2));
}

module.exports = {
  addowner: {
    description: "Añade un owner",
    category: "owner",
    premium: false,
    execute: async (sock, msg, args) => {
      const sender = msg.key.participant || msg.key.remoteJid;
      const number = sender.split("@")[0];

      if (number !== OWNER_ABSOLUTO) {
        return sock.sendMessage(msg.key.remoteJid, {
          text: "⛔ Solo el owner absoluto puede usar este comando."
        });
      }

      const target = (args[0] || "").replace(/\D/g, "");

      if (!target) {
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
      const sender = msg.key.participant || msg.key.remoteJid;
      const number = sender.split("@")[0];

      if (number !== OWNER_ABSOLUTO) {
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
      
