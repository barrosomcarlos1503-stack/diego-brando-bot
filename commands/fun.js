
const jokes = [
  "¿Qué hace una abeja en el gimnasio? ¡Zum-ba!",
  "¿Qué le dijo un techo a otro? Techo de menos.",
  "¿Qué hace una computadora cuando tiene frío? Cierra Windows.",
  "¿Cuál es el colmo de un jardinero? Que siempre lo dejen plantado."
];

const facts = [
  "Los pulpos tienen tres corazones.",
  "La miel puede conservarse durante muchísimo tiempo.",
  "Los tiburones existen desde antes que los árboles.",
  "Los flamencos pueden descansar sobre una sola pata."
];

const riddles = [
  {
    question: "Tengo agujas y no sé coser. ¿Qué soy?",
    answer: "El reloj."
  },
  {
    question: "Cuanto más quitas, más grande se vuelve. ¿Qué es?",
    answer: "Un agujero."
  },
  {
    question: "Tiene dientes y no come. ¿Qué es?",
    answer: "El peine."
  }
];

function random(array) {
  return array[Math.floor(Math.random() * array.length)];
}

module.exports = {
  joke: {
    description: "Cuenta un chiste",
    category: "fun",
    premium: false,
    execute: async (sock, msg) => {
      await sock.sendMessage(msg.key.remoteJid, {
        text: `♛ CHISTE ♛\n\n${random(jokes)}`
      });
    }
  },

  fact: {
    description: "Dato curioso",
    category: "fun",
    premium: false,
    execute: async (sock, msg) => {
      await sock.sendMessage(msg.key.remoteJid, {
        text: `♛ DATO CURIOSO ♛\n\n${random(facts)}`
      });
    }
  },

  love: {
    description: "Calcula un porcentaje de amistad",
    category: "fun",
    premium: false,
    execute: async (sock, msg, args) => {
      const name = args.join(" ");

      if (!name) {
        return sock.sendMessage(msg.key.remoteJid, {
          text: "Uso: .love nombre"
        });
      }

      const percentage = Math.floor(Math.random() * 101);

      await sock.sendMessage(msg.key.remoteJid, {
        text: `♛ MEDIDOR ♛\n\n${name}: ${percentage}%`
      });
    }
  },

  ship: {
    description: "Crea una pareja ficticia",
    category: "fun",
    premium: false,
    execute: async (sock, msg, args) => {
      if (args.length < 2) {
        return sock.sendMessage(msg.key.remoteJid, {
          text: "Uso: .ship nombre1 nombre2"
        });
      }

      const percentage = Math.floor(Math.random() * 101);

      await sock.sendMessage(msg.key.remoteJid, {
        text: `♛ SHIP ♛\n\n${args[0]} ❤ ${args[1]}\nCompatibilidad ficticia: ${percentage}%`
      });
    }
  },

  "8ball": {
    description: "Responde una pregunta al azar",
    category: "fun",
    premium: false,
    execute: async (sock, msg, args) => {
      if (!args.length) {
        return sock.sendMessage(msg.key.remoteJid, {
          text: "Uso: .8ball tu pregunta"
        });
      }

      const answers = [
        "Sí.",
        "No.",
        "Es posible.",
        "No puedo asegurarlo.",
        "Quizás más adelante.",
        "Definitivamente."
      ];

      await sock.sendMessage(msg.key.remoteJid, {
        text: `♛ ORÁCULO ♛\n\n${random(answers)}`
      });
    }
  },

  riddle: {
    description: "Presenta una adivinanza",
    category: "fun",
    premium: false,
    execute: async (sock, msg) => {
      const riddle = random(riddles);

      await sock.sendMessage(msg.key.remoteJid, {
        text: `♛ ADIVINANZA ♛\n\n${riddle.question}\n\nRespuesta: ${riddle.answer}`
      });
    }
  }
};
