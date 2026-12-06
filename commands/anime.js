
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
        `♛ INFORMACIÓN DE ANIME ♛\n\nTítulo: ${query}\n\nPara consultar datos reales, falta conectar una API de anime.`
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
        `♛ INFORMACIÓN DE MANGA ♛\n\nTítulo: ${query}\n\nLa búsqueda de datos reales se conectará próximamente.`
      );
    }
  },

  waifu: {
    description: "Muestra una waifu aleatoria",
    category: "anime",
    premium: false,
    execute: async (sock, msg) => {
      return send(sock, msg,
        "♛ WAIFU ♛\n\nEste comando necesita conectarse a un servicio de imágenes para mostrar resultados."
      );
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
        `♛ PERSONAJE ♛\n\nNombre: ${query}\n\nFalta conectar una fuente de información para obtener su biografía.`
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
