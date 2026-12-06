const fs = require("fs");
const path = require("path");

const OWNER_ABSOLUTO = "5493764672185";
const DB_PATH = path.join(__dirname, "../owners.json");

function getOwners() {
  try {
    if (!fs.existsSync(DB_PATH)) {
      fs.writeFileSync(DB_PATH, "[]", "utf8");
    }

    const data = JSON.parse(fs.readFileSync(DB_PATH, "utf8"));

    if (!Array.isArray(data)) {
      console.error("[OWNERS] owners.json no contiene una lista.");
      return [];
    }

    return [...new Set(
      data
        .filter(number => typeof number === "string")
        .map(number => number.replace(/\D/g, ""))
        .filter(number =>
          number.length >= 8 &&
          number.length <= 15 &&
          number !== OWNER_ABSOLUTO
        )
    )];
  } catch (error) {
    console.error("[OWNERS] Error leyendo owners.json:", error);
    return [];
  }
}

function saveOwners(owners) {
  const validOwners = [...new Set(
    owners
      .map(number => String(number).replace(/\D/g, ""))
      .filter(number =>
        number.length >= 8 &&
        number.length <= 15 &&
        number !== OWNER_ABSOLUTO
      )
  )];

  fs.writeFileSync(
    DB_PATH,
    JSON.stringify(validOwners, null, 2),
    "utf8"
  );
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
    );
}

function isAbsoluteOwner(msg) {
  return senderNumbers(msg).includes(OWNER_ABSOLUTO);
}

function isOwner(msg) {
  const numbers = senderNumbers(msg);

  if (numbers.includes(OWNER_ABSOLUTO)) return true;

  return getOwners().some(number => numbers.includes(number));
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
          text: "⛔ Solo Umbraofc, owner absoluto, puede añadir owners."
        });
      }

      const target = (args[0] || "").replace(/\D/g, "");

      if (target.length < 8 || target.length > 15) {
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
          text: "⛔ Solo Umbraofc, owner absoluto, puede quitar owners."
        });
      }

      const target = (args[0] || "").replace(/\D/g, "");

      if (target.length < 8 || target.length > 15) {
        return sock.sendMessage(msg.key.remoteJid, {
          text: "Uso: .delowner 549XXXXXXXXX"
        });
      }

      if (target === OWNER_ABSOLUTO) {
        return sock.sendMessage(msg.key.remoteJid, {
          text: "⛔ No puedes quitar al owner absoluto."
        });
      }

      const owners = getOwners();
      const updated = owners.filter(number => number !== target);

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
        ...owners.map((number, index) =>
          `${index + 1}. ${number}`
        )
      ];

      return sock.sendMessage(msg.key.remoteJid, {
        text: `『 DIEGO BRANDO 』\n\n${list.join("\n")}`
      });
    }
  }
};
                    
