async function send(sock, msg, text) {
  return sock.sendMessage(msg.key.remoteJid, { text });
}

module.exports = {
  anime: {
    description: "Información de un anime",
    category: "anime",
    premium: false,
    execute: async (sock, msg, args) => {
      const query = args.join(" ");

      if (!query) {
        return send(sock, msg, "Uso: .anime nombre del anime");
      }

      return send(sock, msg,
        `♛ INFORMACIÓN DE ANIME ♛\n\nTítulo: ${query}\n\nFalta conectar una API de anime.`
      );
    }
  },

  manga: {
    description: "Información de un manga",
    category: "anime",
    premium: false,
    execute: async (sock, msg, args) => {
      const query = args.join(" ");

      if (!query) {
        return send(sock, msg, "Uso: .manga nombre del manga");
      }

      return send(sock, msg,
        `♛ INFORMACIÓN DE MANGA ♛\n\nTítulo: ${query}\n\nFalta conectar una API de manga.`
      );
    }
  },

  waifu: {
    description: "Envía una imagen aleatoria de anime",
    category: "anime",
    premium: false,
    execute: async (sock, msg) => {
      try {
        await send(sock, msg, "♛ Buscando una imagen de anime...");

        const response = await fetch(
          "https://nekos.best/api/v2/waifu"
        );

        if (!response.ok) {
          throw new Error("La API no respondió correctamente.");
        }

        const data = await response.json();
        const imageUrl = data.results?.[0]?.url;

        if (!imageUrl) {
          throw new Error("No se encontró ninguna imagen.");
        }

        await sock.sendMessage(msg.key.remoteJid, {
          image: { url: imageUrl },
          caption: "♛ DIEGO BRANDO ♛\n\nImagen aleatoria de anime."
        });

      } catch (error) {
        console.error("[WAIFU]", error);

        await send(
          sock,
          msg,
          "❌ No pude conseguir una imagen. Inténtalo nuevamente."
        );
      }
    }
  },

  character: {
    description: "Información de un personaje",
    category: "anime",
    premium: false,
    execute: async (sock, msg, args) => {
      const query = args.join(" ");

      if (!query) {
        return send(sock, msg, "Uso: .character nombre del personaje");
      }

      return send(sock, msg,
        `♛ PERSONAJE ♛\n\nNombre: ${query}\n\nFalta conectar una fuente de información.`
      );
    }
  },

  animesearch: {
    description: "Busca un anime",
    category: "anime",
    premium: false,
    execute: async (sock, msg, args) => {
      const query = args.join(" ");

      if (!query) {
        return send(sock, msg, "Uso: .animesearch nombre");
      }

      return send(sock, msg,
        `♛ BÚSQUEDA ♛\n\nBuscando: ${query}\n\nLa búsqueda online todavía no está conectada.`
      );
    }
  }
};
