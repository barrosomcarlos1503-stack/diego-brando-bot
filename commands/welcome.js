
const {
  getGroupSettings,
  updateGroupSettings
} = require("../lib/groupSettings");

function getSenderInfo(msg) {
  const key = msg?.key || {};

  const candidates = [
    key.participantAlt,
    key.participant
  ].filter(value => typeof value === "string" && value);

  const jid = candidates.find(value =>
    value.endsWith("@s.whatsapp.net") ||
    value.endsWith("@c.us")
  ) || candidates[0] || "";

  const phone = jid
    .split("@")[0]
    .split(":")[0]
    .replace(/\D/g, "");

  return { jid, phone, candidates };
}

function normalizeJid(value) {
  if (typeof value !== "string") return "";

  return value
    .split(":")[0]
    .toLowerCase();
}

function getParticipantNumbers(participant) {
  const values = [
    participant?.id,
    participant?.jid,
    participant?.phoneNumber,
    participant?.lid
  ];

  return values
    .filter(value => typeof value === "string" && value)
    .map(value => {
      const normalized = normalizeJid(value);

      return {
        jid: normalized,
        number: normalized
          .split("@")[0]
          .replace(/\D/g, "")
      };
    });
}

async function isAdmin(sock, msg) {
  try {
    const groupId = msg.key.remoteJid;

    if (!groupId?.endsWith("@g.us")) return false;

    const metadata = await sock.groupMetadata(groupId);
    const sender = getSenderInfo(msg);

    if (!sender.jid && !sender.phone) return false;

    return metadata.participants.some(participant => {
      if (
        participant.admin !== "admin" &&
        participant.admin !== "superadmin"
      ) {
        return false;
      }

      const ids = getParticipantNumbers(participant);

      return ids.some(item =>
        sender.candidates.some(candidate =>
          normalizeJid(candidate) === item.jid
        ) ||
        (sender.phone && item.number === sender.phone)
      );
    });

  } catch (error) {
    console.error("[WELCOME ADMIN]", error);
    return false;
  }
}

function formatMessage(message, user, group) {
  return String(message || "")
    .replace(/@user/g, `@${user}`)
    .replace(/@group/g, group || "este grupo");
}

async function executeWelcome(sock, msg, args, command) {
  const groupId = msg.key.remoteJid;

  if (!groupId?.endsWith("@g.us")) {
    return sock.sendMessage(groupId, {
      text: "Este comando solo funciona en grupos."
    }, { quoted: msg });
  }

  if (!(await isAdmin(sock, msg))) {
    return sock.sendMessage(groupId, {
      text: "Solo los administradores del grupo pueden utilizar este comando."
    }, { quoted: msg });
  }

  const settings = getGroupSettings(groupId);
  const text = args.join(" ").trim();

  if (command === "setwelcome") {
    updateGroupSettings(groupId, "welcome", {
      enabled: true,
      ...(text ? { message: text } : {})
    });

    const updated = getGroupSettings(groupId);

    return sock.sendMessage(groupId, {
      text:
        `✅ Bienvenida activada.\n\n` +
        `Mensaje: ${updated.welcome.message}\n\n` +
        `Variables: @user y @group`
    }, { quoted: msg });
  }

  if (command === "delwelcome") {
    updateGroupSettings(groupId, "welcome", {
      enabled: false
    });

    return sock.sendMessage(groupId, {
      text: "❌ Bienvenida desactivada."
    }, { quoted: msg });
  }

  if (command === "welcome") {
    return sock.sendMessage(groupId, {
      text:
        `Bienvenida: ${settings.welcome.enabled ? "Activada" : "Desactivada"}\n\n` +
        `Mensaje: ${settings.welcome.message}`
    }, { quoted: msg });
  }

  if (command === "setbye") {
    updateGroupSettings(groupId, "bye", {
      enabled: true,
      ...(text ? { message: text } : {})
    });

    const updated = getGroupSettings(groupId);

    return sock.sendMessage(groupId, {
      text:
        `✅ Despedida activada.\n\n` +
        `Mensaje: ${updated.bye.message}\n\n` +
        `Variables: @user y @group`
    }, { quoted: msg });
  }

  if (command === "delbye") {
    updateGroupSettings(groupId, "bye", {
      enabled: false
    });

    return sock.sendMessage(groupId, {
      text: "❌ Despedida desactivada."
    }, { quoted: msg });
  }

  if (command === "bye") {
    return sock.sendMessage(groupId, {
      text:
        `Despedida: ${settings.bye.enabled ? "Activada" : "Desactivada"}\n\n` +
        `Mensaje: ${settings.bye.message}`
    }, { quoted: msg });
  }

  if (command === "testwelcome" || command === "testbye") {
    const type = command === "testwelcome" ? "welcome" : "bye";
    const metadata = await sock.groupMetadata(groupId);
    const sender = getSenderInfo(msg);

    if (!sender.phone || !sender.jid) {
      return sock.sendMessage(groupId, {
        text: "No pude identificar tu número para realizar la prueba."
      }, { quoted: msg });
    }

    return sock.sendMessage(groupId, {
      text: formatMessage(
        settings[type].message,
        sender.phone,
        metadata.subject
      ),
      mentions: [sender.jid]
    }, { quoted: msg });
  }
}

module.exports = {
  setwelcome: {
    description: "Activa y configura la bienvenida",
    category: "groups",
    premium: false,
    execute: (sock, msg, args) =>
      executeWelcome(sock, msg, args, "setwelcome")
  },

  delwelcome: {
    description: "Desactiva la bienvenida",
    category: "groups",
    premium: false,
    execute: (sock, msg, args) =>
      executeWelcome(sock, msg, args, "delwelcome")
  },

  welcome: {
    description: "Consulta la bienvenida",
    category: "groups",
    premium: false,
    execute: (sock, msg, args) =>
      executeWelcome(sock, msg, args, "welcome")
  },

  setbye: {
    description: "Activa y configura la despedida",
    category: "groups",
    premium: false,
    execute: (sock, msg, args) =>
      executeWelcome(sock, msg, args, "setbye")
  },

  delbye: {
    description: "Desactiva la despedida",
    category: "groups",
    premium: false,
    execute: (sock, msg, args) =>
      executeWelcome(sock, msg, args, "delbye")
  },

  bye: {
    description: "Consulta la despedida",
    category: "groups",
    premium: false,
    execute: (sock, msg, args) =>
      executeWelcome(sock, msg, args, "bye")
  },

  testwelcome: {
    description: "Prueba la bienvenida",
    category: "groups",
    premium: false,
    execute: (sock, msg, args) =>
      executeWelcome(sock, msg, args, "testwelcome")
  },

  testbye: {
    description: "Prueba la despedida",
    category: "groups",
    premium: false,
    execute: (sock, msg, args) =>
      executeWelcome(sock, msg, args, "testbye")
  }
};
          
