
const general = require("./general");
const ownerModule = require("./owner");
const premium = require("./premium");
const groups = require("./groups");
const tools = require("./tools");
const fun = require("./fun");
const anime = require("./anime");
const welcome = require("./welcome");

const { isAbsoluteOwner } = ownerModule;

const owner = {
  addowner: ownerModule.addowner,
  delowner: ownerModule.delowner,
  owners: ownerModule.owners
};

const pairing = require("../lib/pairing");

async function onlyAbsoluteOwner(sock, msg) {
  if (isAbsoluteOwner(msg)) return true;

  await sock.sendMessage(msg.key.remoteJid, {
    text: "⛔ Solo el owner absoluto puede utilizar este comando."
  });

  return false;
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

  serbot: {
    description: "Vincula un sub-bot",
    category: "subbots",
    premium: false,
    execute: async (sock, msg, args) => {
      if (!(await onlyAbsoluteOwner(sock, msg))) return;

      const number = (args[0] || "").replace(/\D/g, "");

      if (!number) {
        return sock.sendMessage(msg.key.remoteJid, {
          text: "Uso: .serbot 549XXXXXXXXX"
        });
      }

      try {
        await pairing.startSubBot(
          number,
          (chat, content) => sock.sendMessage(chat, content),
          msg.key.remoteJid
        );
      } catch (error) {
        console.error("[SUBBOT]", error);

        await sock.sendMessage(msg.key.remoteJid, {
          text: `No se pudo iniciar el sub-bot: ${error.message}`
        });
      }
    }
  },

  bots: {
    description: "Muestra los sub-bots",
    category: "subbots",
    premium: false,
    execute: async (sock, msg) => {
      if (!(await onlyAbsoluteOwner(sock, msg))) return;

      const active = pairing.getActiveBots();
      const pending = pairing.getPendingBots();

      const text = [
        "♛ DIEGO BRANDO — SUB-BOTS ♛",
        "",
        "CONECTADOS:",
        active.map((n, i) => `${i + 1}. ${n}`).join("\n") || "Ninguno",
        "",
        "PENDIENTES:",
        pending.map((n, i) => `${i + 1}. ${n}`).join("\n") || "Ninguno"
      ].join("\n");

      await sock.sendMessage(msg.key.remoteJid, { text });
    }
  },

  stopbot: {
    description: "Desconecta un sub-bot",
    category: "subbots",
    premium: false,
    execute: async (sock, msg, args) => {
      if (!(await onlyAbsoluteOwner(sock, msg))) return;

      const number = (args[0] || "").replace(/\D/g, "");

      if (!number) {
        return sock.sendMessage(msg.key.remoteJid, {
          text: "Uso: .stopbot 549XXXXXXXXX"
        });
      }

      const stopped = await pairing.stopSubBot(number);

      await sock.sendMessage(msg.key.remoteJid, {
        text: stopped
          ? `♛ Sub-bot ${number} desconectado.`
          : "No se encontró ese sub-bot activo."
      });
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
