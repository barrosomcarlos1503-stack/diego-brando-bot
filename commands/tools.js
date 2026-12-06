function calculate(expression) {
  const tokens = expression.match(/\d+(?:\.\d+)?|[()+\-*/%]/g);

  if (!tokens || tokens.join("") !== expression.replace(/\s/g, "")) {
    throw new Error("Expresión inválida");
  }

  let position = 0;

  function parseExpression() {
    let value = parseTerm();

    while (tokens[position] === "+" || tokens[position] === "-") {
      const operator = tokens[position++];
      const right = parseTerm();
      value = operator === "+" ? value + right : value - right;
    }

    return value;
  }

  function parseTerm() {
    let value = parseFactor();

    while (["*", "/", "%"].includes(tokens[position])) {
      const operator = tokens[position++];
      const right = parseFactor();

      if ((operator === "/" || operator === "%") && right === 0) {
        throw new Error("División por cero");
      }

      if (operator === "*") value *= right;
      if (operator === "/") value /= right;
      if (operator === "%") value %= right;
    }

    return value;
  }

  function parseFactor() {
    const token = tokens[position++];

    if (token === "+") return parseFactor();
    if (token === "-") return -parseFactor();

    if (token === "(") {
      const value = parseExpression();

      if (tokens[position++] !== ")") {
        throw new Error("Paréntesis inválidos");
      }

      return value;
    }

    const value = Number(token);

    if (!Number.isFinite(value)) {
      throw new Error("Número inválido");
    }

    return value;
  }

  const result = parseExpression();

  if (position !== tokens.length || !Number.isFinite(result)) {
    throw new Error("Operación inválida");
  }

  return result;
}

module.exports = {
  calc: {
    description: "Calculadora básica",
    category: "tools",
    premium: false,
    execute: async (sock, msg, args) => {
      try {
        const expression = args.join("");
        if (!expression) throw new Error("Falta operación");

        const result = calculate(expression);

        await sock.sendMessage(msg.key.remoteJid, {
          text: `♛ DIEGO BRANDO ♛\n\nResultado: ${result}`
        });
      } catch {
        await sock.sendMessage(msg.key.remoteJid, {
          text: "❌ Operación no válida. Ejemplo: .calc 25*4"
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
