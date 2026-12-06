
module.exports = {
  menu: {
    description: "Muestra el menú principal",
    category: "general",
    premium: false,
    execute: async (sock, msg) => {
      const from = msg.key.remoteJid;

      const menu = `
╔════════════════════════════╗
║       𝐃𝐈𝐄𝐆𝐎 𝐁𝐑𝐀𝐍𝐃𝐎       ║
║        THE WORLD           ║
╚════════════════════════════╝

♛ 𝐆𝐄𝐍𝐄𝐑𝐀𝐋
│
├─ .menu
├─ .ping
├─ .info
└─ .owner

「 THE WORLD IS MINE 」
      `;

      await sock.sendMessage(from, { text: menu });
    }
  },

  ping: {
    description: "Comprueba la conexión",
    category: "general",
    premium: false,
    execute: async (sock, msg) => {
      await sock.sendMessage(msg.key.remoteJid, {
        text: "⚡ DIEGO BRANDO: ONLINE."
      });
    }
  },

  info: {
    description: "Información del bot",
    category: "general",
    premium: false,
    execute: async (sock, msg) => {
      await sock.sendMessage(msg.key.remoteJid, {
        text: "♛ DIEGO BRANDO\nVersión: 1.0.0\nSistema: Baileys"
      });
    }
  },

  owner: {
    description: "Muestra el propietario",
    category: "general",
    premium: false,
    execute: async (sock, msg) => {
      await sock.sendMessage(msg.key.remoteJid, {
        text: "♛ Owner principal: +5493764672185"
      });
    }
  }
};
