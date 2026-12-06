async function send(sock, msg, text) {
  return sock.sendMessage(msg.key.remoteJid, { text });
}

const API = "https://api.jikan.moe/v4";

function isAdult(item) {
  const rating = String(item.rating || "").toLowerCase();

  return (
    rating.includes("hentai") ||
    rating.includes("mild nudity") ||
    rating.includes("erotica") ||
    rating.includes("adult")
  );
}

async function searchJikan(type, query, limit = 5) {
  const params = new URLSearchParams({
    q: query,
    limit: String(limit)
  });

  const response = await fetch(
    `${API}/${type}?${params}`,
    { signal: AbortSignal.timeout(15000) }
  );

  if (response.status === 429) {
    throw new Error("RATE_LIMIT");
  }

  if (!response.ok) {
    throw new Error("API_ERROR");
  }

  const json = await response.json();
  return (json.data || []).filter(item => !isAdult(item));
}

function getScore(item) {
  return item.score ? `${item.score}/10` : "Sin puntuación";
}

function getAnimeInfo(anime) {
  return [
    "♛ INFORMACIÓN DE ANIME ♛",
    "",
    `Título: ${anime.title || "Desconocido"}`,
    `Título en inglés: ${anime.title_english || "No disponible"}`,
    `Tipo: ${anime.type || "Desconocido"}`,
    `Episodios: ${anime.episodes ?? "Desconocido"}`,
    `Estado: ${anime.status || "Desconocido"}`,
    `Puntuación: ${getScore(anime)}`,
    `Año: ${anime.year || "Desconocido"}`,
    "",
    `Más información: ${anime.url || "No disponible"}`,
    "",
    "♛ DIEGO BRANDO BOT ♛"
  ].join("\n");
}

function getMangaInfo(manga) {
  return [
    "♛ INFORMACIÓN DE MANGA ♛",
    "",
    `Título: ${manga.title || "Desconocido"}`,
    `Título en inglés: ${manga.title_english || "No disponible"}`,
    `Tipo: ${manga.type || "Desconocido"}`,
    `Capítulos: ${manga.chapters ?? "Desconocido"}`,
    `Volúmenes: ${manga.volumes ?? "Desconocido"}`,
    `Estado: ${manga.status || "Desconocido"}`,
    `Puntuación: ${getScore(manga)}`,
    "",
    `Más información: ${manga.url || "No disponible"}`,
    "",
    "♛ DIEGO BRANDO BOT ♛"
  ].join("\n");
}

function getCharacterInfo(character) {
  return [
    "♛ INFORMACIÓN DE PERSONAJE ♛",
    "",
    `Nombre: ${character.name || "Desconocido"}`,
    `Nombre japonés: ${character.name_kanji || "No disponible"}`,
    `Favoritos: ${character.favorites ?? 0}`,
    "",
    `Más información: ${character.url || "No disponible"}`,
    "",
    "♛ DIEGO BRANDO BOT ♛"
  ].join("\n");
}

async function handleError(sock, msg, error) {
  console.error("[ANIME API]", error);

  let message = "❌ No pude obtener los datos. Inténtalo nuevamente más tarde.";

  if (error.message === "RATE_LIMIT") {
    message = "⏳ La API recibió demasiadas solicitudes. Espera un momento e inténtalo otra vez.";
  }

  return send(sock, msg, message);
}

module.exports = {
  anime: {
    description: "Busca información de un anime",
    category: "anime",
    premium: false,

    execute: async (sock, msg, args) => {
      const query = args.join(" ").trim();

      if (!query) {
        return send(sock, msg, "Uso: .anime nombre del anime");
      }

      try {
        await send(sock, msg, "♛ Buscando información del anime...");

        const results = await searchJikan("anime", query, 5);

        if (!results.length) {
          return send(sock, msg, "❌ No encontré ese anime.");
        }

        return send(sock, msg, getAnimeInfo(results[0]));
      } catch (error) {
        return handleError(sock, msg, error);
      }
    }
  },

  animesearch: {
    description: "Busca varios animes por nombre",
    category: "anime",
    premium: false,

    execute: async (sock, msg, args) => {
      const query = args.join(" ").trim();

      if (!query) {
        return send(sock, msg, "Uso: .animesearch nombre");
      }

      try {
        await send(sock, msg, "♛ Buscando animes...");

        const results = await searchJikan("anime", query, 10);

        if (!results.length) {
          return send(sock, msg, "❌ No encontré resultados.");
        }

        const list = results.slice(0, 5).map((anime, index) => {
          return [
            `${index + 1}. ${anime.title}`,
            `Tipo: ${anime.type || "Desconocido"}`,
            `Puntuación: ${getScore(anime)}`,
            `Año: ${anime.year || "Desconocido"}`,
            `URL: ${anime.url}`
          ].join("\n");
        });

        return send(
          sock,
          msg,
          `♛ RESULTADOS DE ANIME ♛\n\n${list.join("\n\n")}\n\n♛ DIEGO BRANDO BOT ♛`
        );
      } catch (error) {
        return handleError(sock, msg, error);
      }
    }
  },

  manga: {
    description: "Busca información de un manga",
    category: "anime",
    premium: false,

    execute: async (sock, msg, args) => {
      const query = args.join(" ").trim();

      if (!query) {
        return send(sock, msg, "Uso: .manga nombre del manga");
      }

      try {
        await send(sock, msg, "♛ Buscando información del manga...");

        const results = await searchJikan("manga", query, 5);

        if (!results.length) {
          return send(sock, msg, "❌ No encontré ese manga.");
        }

        return send(sock, msg, getMangaInfo(results[0]));
      } catch (error) {
        return handleError(sock, msg, error);
      }
    }
  },

  character: {
    description: "Busca información de un personaje",
    category: "anime",
    premium: false,

    execute: async (sock, msg, args) => {
      const query = args.join(" ").trim();

      if (!query) {
        return send(sock, msg, "Uso: .character nombre del personaje");
      }

      try {
        await send(sock, msg, "♛ Buscando personaje...");

        const results = await searchJikan("characters", query, 5);

        if (!results.length) {
          return send(sock, msg, "❌ No encontré ese personaje.");
        }

        return send(sock, msg, getCharacterInfo(results[0]));
      } catch (error) {
        return handleError(sock, msg, error);
      }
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
          "https://nekos.best/api/v2/waifu",
          { signal: AbortSignal.timeout(15000) }
        );

        if (!response.ok) {
          throw new Error("API de imágenes no disponible.");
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
  }
};
