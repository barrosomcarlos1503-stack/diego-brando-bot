
const general = require("./general");
const ownerModule = require("./owner");
const premium = require("./premium");
const groups = require("./groups");
const tools = require("./tools");
const fun = require("./fun");
const anime = require("./anime");
const welcome = require("./welcome");
const broadcast = require("./broadcast");

const { isAbsoluteOwner } = ownerModule;
const pairing = require("../lib/pairing");

const owner = {
  addowner: ownerModule.addowner,
  delowner: ownerModule.delowner,
  owners: ownerModule.owners
};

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
      (
        jid.endsWith("@s.whatsapp.net") ||
        jid.endsWith("@c.us")
      )
    ) {
      const number = jid
        .split("@")[0]
        .split(":")[0]
        .replace(/\D/g, "");

      if (/^\d{8,15}$/.test(number)) return number;
    }
  }

  return "";
}

function isSubOwner(msg, options = {}) {
  return (
    typeof options.isSubBotOwner === "function" &&
    options.isSubBotOwner(msg)
  );
}

function hasPremium(msg, options = {}) {
  return (
    typeof options.hasPremium === "function" &&
    options.hasPremium(msg)
  );
}

function isMainOwner(msg) {
  return isAbsoluteOwner(msg);
}

function reply(sock, msg, text) {
  return sock.sendMessage(
    msg.key.remoteJid,
    { text },
    { quoted: msg }
  );
}

const commands = {
  ...general,
  ...owner,
  ...premium,
  ...groups,
  ...tools,
  ...fun,
  ...anime,
  ...welcome,
  ...broadcast,

  serbot: {
    description: "Vincula tu propio número como sub-bot",
    category: "subbots",
    premium: false,

    execute: async (sock, msg, args, options = {}) => {
      const absoluteOwner = isMainOwner(msg);
      const premiumUser = hasPremium(msg, options);

      if (!absoluteOwner && !premiumUser) {
        return reply(
          sock,
          msg,
          "♛ SER-BOT PREMIUM ♛\n\nEste comando es exclusivo para usuarios Premium.\nUsa .premium para consultar tu estado."
        );
      }

      const number = senderNumber(msg);

      if (!number) {
        return reply(
          sock,
          msg,
          "No pude identificar tu número de WhatsApp. Usa el comando desde tu chat privado."
        );
      }

      if (args.length > 0) {
        return reply(
          sock,
          msg,
          "Por seguridad, .serbot solo puede vincular el número desde el que estás usando el comando. No puedes indicar otro número."
        );
      }

      try {
        await pairing.startSubBot(
          number,
          number,
          (chat, content) => sock.sendMessage(chat, content),
          msg.key.remoteJid
        );
      } catch (error) {
        console.error("[SERBOT]", error);

        return reply(
          sock,
          msg,
          `No se pudo iniciar el sub-bot: ${error.message}`
        );
      }
    }
  },

  bots: {
    description: "Muestra los sub-bots conectados",
    category: "subbots",
    premium: false,

    execute: async (sock, msg, args, options = {}) => {
      const absoluteOwner = isMainOwner(msg);
      const subOwner = isSubOwner(msg, options);
      const premiumUser = hasPremium(msg, options);

      if (!absoluteOwner && !subOwner && !premiumUser) {
        return reply(
          sock,
          msg,
          "⛔ Este comando está disponible para Premium y owners."
        );
      }

      const sender = senderNumber(msg);
      const active = pairing.getActiveBots();
      const pending = pairing.getPendingBots();

      if (absoluteOwner) {
        const text = [
          "♛ DIEGO BRANDO — SUB-BOTS ♛",
          "",
          "CONECTADOS:",
          active.map((n, i) => `${i + 1}. ${n}`).join("\n") || "Ninguno",
          "",
          "PENDIENTES:",
          pending.map((n, i) => `${i + 1}. ${n}`).join("\n") || "Ninguno"
        ].join("\n");

        return reply(sock, msg, text);
      }

      const status = active.includes(sender)
        ? "CONECTADO"
        : pending.includes(sender)
          ? "PENDIENTE"
          : "NO INICIADO";

      return reply(
        sock,
        msg,
        [
          "♛ MI SUB-BOT ♛",
          "",
          `Número: ${sender || "No identificado"}`,
          `Estado: ${status}`
        ].join("\n")
      );
    }
  },

  stopbot: {
    description: "Desconecta un sub-bot",
    category: "subbots",
    premium: false,

    execute: async (sock, msg, args, options = {}) => {
      const absoluteOwner = isMainOwner(msg);
      const subOwner = isSubOwner(msg, options);
      const premiumUser = hasPremium(msg, options);

      if (!absoluteOwner && !subOwner && !premiumUser) {
        return reply(
          sock,
          msg,
          "⛔ Este comando está disponible para Premium y owners."
        );
      }

      const sender = senderNumber(msg);
      let target;

      if (absoluteOwner) {
        target = String(args[0] || sender).replace(/\D/g, "");
      } else {
        target = sender;

        if (args.length > 0) {
          return reply(
            sock,
            msg,
            "Solo puedes desconectar tu propio sub-bot."
          );
        }
      }

      if (!/^\d{8,15}$/.test(target)) {
        return reply(
          sock,
          msg,
          "No pude identificar el número del sub-bot."
        );
      }

      const stopped = await pairing.stopSubBot(target);

      return reply(
        sock,
        msg,
        stopped
          ? `♛ Sub-bot ${target} desconectado.`
          : "No se encontró ese sub-bot activo."
      );
    }
  }
};

function getCommand(name) {
  return commands[name.toLowerCase()] || null;
}

function getAllCommands() {
  return commands;
}

function getCommandsByCategory(category) {
  return Object.entries(commands)
    .filter(([_, command]) => command.category === category)
    .map(([name, command]) => ({
      name,
      description: command.description,
      premium: command.premium
    }));
}

module.exports = {
  commands,
  getCommand,
  getAllCommands,
  getCommandsByCategory
};
      
