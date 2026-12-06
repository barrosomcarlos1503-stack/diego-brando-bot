
module.exports = {
  calc: {
    description: "Calculadora básica",
    category: "tools",
    premium: false,
    execute: async (sock, msg, args) => {
      const expression = args.join("");

      if (!expression || !/^[\d+\-*/().% ]+$/.test(expression)) {
        return sock.sendMessage(msg.key.remoteJid, {
          text: "Uso: .calc 25*4"
        });
      }

      try {
        const result = Function(`"use strict"; return (${expression})`)();

        if (!Number.isFinite(result)) throw new Error("Invalid");

        await sock.sendMessage(msg.key.remoteJid, {
          text: `♛ DIEGO BRANDO ♛\n\nResultado: ${result}`
        });
      } catch {
        await sock.sendMessage(msg.key.remoteJid, {
          text: "❌ Operación no válida."
        });
      }
    }
  },

  flip: {
    description: "Lanza una moneda",
    category: "tools",
    premium: false,
    execute: async (sock, msg) => {
      const result = Math.random() < 0.5 ? "CARA" : "CRUZ";

      await sock.sendMessage(msg.key.remoteJid, {
        text: `🪙 Resultado: ${result}`
      });
    }
  },

  roll: {
    description: "Lanza un dado",
    category: "tools",
    premium: false,
    execute: async (sock, msg) => {
      const result = Math.floor(Math.random() * 6) + 1;

      await sock.sendMessage(msg.key.remoteJid, {
        text: `🎲 Resultado: ${result}`
      });
    }
  },

  coin: {
    description: "Cara o cruz",
    category: "tools",
    premium: false,
    execute: async (sock, msg) => {
      const result = Math.random() < 0.5 ? "Cara" : "Cruz";

      await sock.sendMessage(msg.key.remoteJid, {
        text: `♛ DIEGO BRANDO ♛\n\n🪙 ${result}`
      });
    }
  },

  say: {
    description: "Repite un mensaje",
    category: "tools",
    premium: false,
    execute: async (sock, msg, args) => {
      const text = args.join(" ");

      if (!text) {
        return sock.sendMessage(msg.key.remoteJid, {
          text: "Uso: .say Hola"
        });
      }

      await sock.sendMessage(msg.key.remoteJid, {
        text: text.slice(0, 1000)
      });
    }
  },

  count: {
    description: "Cuenta caracteres",
    category: "tools",
    premium: false,
    execute: async (sock, msg, args) => {
      const text = args.join(" ");

      await sock.sendMessage(msg.key.remoteJid, {
        text: `Caracteres: ${text.length}\nPalabras: ${text.trim() ? text.trim().split(/\s+/).length : 0}`
      });
    }
  },

  reverse: {
    description: "Invierte un texto",
    category: "tools",
    premium: false,
    execute: async (sock, msg, args) => {
      const text = args.join(" ");

      await sock.sendMessage(msg.key.remoteJid, {
        text: [...text].reverse().join("")
      });
    }
  },

  choose: {
    description: "Elige entre opciones",
    category: "tools",
    premium: false,
    execute: async (sock, msg, args) => {
      const options = args.join(" ").split("|").map(x => x.trim()).filter(Boolean);

      if (options.length < 2) {
        return sock.sendMessage(msg.key.remoteJid, {
          text: "Uso: .choose Pizza | Hamburguesa"
        });
      }

      const selected = options[Math.floor(Math.random() * options.length)];

      await sock.sendMessage(msg.key.remoteJid, {
        text: `♛ DIEGO BRANDO ELIGE ♛\n\n${selected}`
      });
    }
  }
};
    
