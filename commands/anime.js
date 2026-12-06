
module.exports = {
  anime: {
    description: "Información de anime",
    category: "anime",
    premium: false,
    execute: async (sock, msg, args) => {
      const query = args.join(" ");

      if (!query) {
        return sock.sendMessage(msg.key.remoteJid, {
          text: "Uso: .anime Naruto"
        });
      }

      await sock.sendMessage(msg.key.remoteJid, {
        text: `♛ DIEGO BRANDO ♛\n\nBúsqueda solicitada: ${query}\n\nLa búsqueda online se conectará próximamente.`
      });
    }
  },

  manga: {
    description: "Información de manga",
    category: "anime",
    premium: false,
    execute: async (sock, msg, args) => {
      const query = args.join(" ");

      if (!query) {
        return sock.sendMessage(msg.key.remoteJid, {
          text: "Uso: .manga One Piece"
        });
      }

      await sock.sendMessage(msg.key.remoteJid, {
        text: `♛ MANGA SEARCH ♛\n\nBúsqueda: ${query}\n\nLa búsqueda online se conectará próximamente.`
      });
    }
  },

  waifu: {
    description: "Personaje aleatorio",
    category: "anime",
    premium: false,
    execute: async (sock, msg) => {
      const characters = [
        "Rem — Re:Zero",
        "Marin Kitagawa — My Dress-Up Darling",
        "Hinata Hyuga — Naruto",
        "Mikasa Ackerman — Attack on Titan",
        "Nami — One Piece"
      ];

      const selected = characters[
        Math.floor(Math.random() * characters.length)
      ];

      await sock.sendMessage(msg.key.remoteJid, {
        text: `♡ PERSONAJE ALEATORIO ♡\n\n${selected}`
      });
    }
  },

  character: {
    description: "Busca un personaje",
    category: "anime",
    premium: false,
    execute: async (sock, msg, args) => {
      const query = args.join(" ");

      if (!query) {
        return sock.sendMessage(msg.key.remoteJid, {
          text: "Uso: .character Diego Brando"
        });
      }

      await sock.sendMessage(msg.key.remoteJid, {
        text: `♛ CHARACTER SEARCH ♛\n\nPersonaje: ${query}\n\nLa base de datos se conectará próximamente.`
      });
    }
  },

  animesearch: {
    description: "Busca títulos de anime",
    category: "anime",
    premium: false,
    execute: async (sock, msg, args) => {
      const query = args.join(" ");

      if (!query) {
        return sock.sendMessage(msg.key.remoteJid, {
          text: "Uso: .animesearch JoJo"
        });
      }

      await sock.sendMessage(msg.key.remoteJid, {
        text: `✦ ANIME DATABASE ✦\n\nConsulta: ${query}\n\nLa búsqueda online se conectará próximamente.`
      });
    }
  }
};
