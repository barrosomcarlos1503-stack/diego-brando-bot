
module.exports = {
  joke: {
    description: "Cuenta un chiste",
    category: "fun",
    premium: false,
    execute: async (sock, msg) => {
      const jokes = [
        "¿Qué hace una abeja en el gimnasio? ¡Zum-ba!",
        "¿Qué le dice un techo a otro? Techo de menos.",
        "¿Cuál es el café más peligroso? El ex-preso.",
        "¿Qué hace una computadora en el mar? Navega."
      ];

      const joke = jokes[Math.floor(Math.random() * jokes.length)];

      await sock.sendMessage(msg.key.remoteJid, {
        text: `♛ DIEGO BRANDO ♛\n\n${joke}`
      });
    }
  },

  fact: {
    description: "Dato curioso",
    category: "fun",
    premium: false,
    execute: async (sock, msg) => {
      const facts = [
        "Los pulpos tienen tres corazones.",
        "La miel puede conservarse durante muchísimo tiempo.",
        "Los tiburones existen desde antes que los árboles.",
        "Los flamencos nacen con plumas grises.",
        "Los koalas tienen huellas dactilares."
      ];

      const fact = facts[Math.floor(Math.random() * facts.length)];

      await sock.sendMessage(msg.key.remoteJid, {
        text: `✦ DATO CURIOSO ✦\n\n${fact}`
      });
    }
  },

  love: {
    description: "Calcula compatibilidad ficticia",
    category: "fun",
    premium: false,
    execute: async (sock, msg, args) => {
      const names = args.join(" ");

      if (!names) {
        return sock.sendMessage(msg.key.remoteJid, {
          text: "Uso: .love Nombre1 y Nombre2"
        });
      }

      const percentage = Math.floor(Math.random() * 101);

      await sock.sendMessage(msg.key.remoteJid, {
        text: `♡ LOVE CALCULATOR ♡\n\n${names}\nCompatibilidad ficticia: ${percentage}%`
      });
    }
  },

  ship: {
    description: "Crea una pareja ficticia",
    category: "fun",
    premium: false,
    execute: async (sock, msg, args) => {
      const names = args.join(" ");

      if (!names) {
        return sock.sendMessage(msg.key.remoteJid, {
          text: "Uso: .ship Nombre1 y Nombre2"
        });
      }

      const percentage = Math.floor(Math.random() * 101);

      await sock.sendMessage(msg.key.remoteJid, {
        text: `♡ SHIP GENERATOR ♡\n\nPareja: ${names}\nPorcentaje: ${percentage}%`
      });
    }
  },

  "8ball": {
    description: "Bola mágica",
    category: "fun",
    premium: false,
    execute: async (sock, msg, args) => {
      if (!args.length) {
        return sock.sendMessage(msg.key.remoteJid, {
          text: "Haz una pregunta. Ejemplo: .8ball ¿Ganaremos?"
        });
      }

      const answers = [
        "Sí, definitivamente.",
        "Es muy probable.",
        "No cuentes con ello.",
        "El futuro es incierto.",
        "Las señales apuntan al sí.",
        "Inténtalo más tarde."
      ];

      const answer = answers[Math.floor(Math.random() * answers.length)];

      await sock.sendMessage(msg.key.remoteJid, {
        text: `🔮 THE WORLD ORACLE\n\n${answer}`
      });
    }
  },

  riddle: {
    description: "Adivinanza",
    category: "fun",
    premium: false,
    execute: async (sock, msg) => {
      const riddles = [
        ["Tiene agujas y no cose. ¿Qué es?", "El reloj."],
        ["Cuanto más le quitas, más grande se vuelve. ¿Qué es?", "Un agujero."],
        ["Tiene dientes y no come. ¿Qué es?", "El peine."]
      ];

      const selected = riddles[Math.floor(Math.random() * riddles.length)];

      await sock.sendMessage(msg.key.remoteJid, {
        text: `♟ ADIVINANZA ♟\n\n${selected[0]}\n\nRespuesta: ${selected[1]}`
      });
    }
  }
};
        
