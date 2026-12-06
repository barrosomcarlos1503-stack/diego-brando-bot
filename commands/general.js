const BOT_NAME = "DIEGO BRANDO";
const OWNER = "5493764672185";
const CHANNEL = "https://whatsapp.com/channel/0029Vb95qUICHDycwkP2tY1S";

module.exports = {
  menu: {
    description: "Muestra el menú principal",
    category: "general",
    premium: false,

    execute: async (sock, msg, args, options = {}) => {
      const premium =
        typeof options.hasPremium === "function" &&
        options.hasPremium(msg);

      const absoluteOwner =
        typeof options.isAbsoluteOwner === "function" &&
        options.isAbsoluteOwner(msg);

      const subOwner =
        typeof options.isSubBotOwner === "function" &&
        options.isSubBotOwner(msg);

      const sections = [
        `╔════════════════════════════╗
       ♛ ${BOT_NAME} ♛
╚════════════════════════════╝

「 EL MUNDO ESTÁ EN MIS MANOS 」

┏━━〔 INFORMACIÓN 〕
┃ .menu
┃ .ping
┃ .info
┃ .owner
┗━━━━━━━━━━━━━━━━

┏━━〔 HERRAMIENTAS 〕
┃ .calc
┃ .flip
┃ .roll
┃ .coin
┃ .say
┃ .count
┃ .reverse
┃ .choose
┗━━━━━━━━━━━━━━━━

┏━━〔 DIVERSIÓN 〕
┃ .joke
┃ .fact
┃ .love
┃ .ship
┃ .8ball
┃ .riddle
┗━━━━━━━━━━━━━━━━

┏━━〔 ANIME 〕
┃ .anime
┃ .manga
┃ .waifu
┃ .character
┃ .animesearch
┗━━━━━━━━━━━━━━━━

┏━━〔 GRUPOS 〕
┃ .kick
┃ .promote
┃ .demote
┃ .tagall
┃ .hidetag
┃ .setwelcome
┃ .delwelcome
┃ .welcome
┃ .testwelcome
┃ .setbye
┃ .delbye
┃ .bye
┃ .testbye
┗━━━━━━━━━━━━━━━━`
      ];

      if (premium || absoluteOwner || subOwner) {
        sections.push(`
┏━━〔 PREMIUM 〕
┃ .serbot
┃ .bots
┃ .stopbot
┃ .bc
┃ .token
┃ .premium
┗━━━━━━━━━━━━━━━━`);
      }

      if (absoluteOwner) {
        sections.push(`
┏━━〔 OWNER ABSOLUTO 〕
┃ .addowner
┃ .delowner
┃ .owners
┃ .generartoken
┃ .delpremium
┃ .listpremium
┗━━━━━━━━━━━━━━━━`);
      }

      sections.push(`
╔════════════════════════════╗
       POWERED BY UMBRAOFC
╚════════════════════════════╝

Canal oficial:
${CHANNEL}`);

      return sock.sendMessage(
        msg.key.remoteJid,
        { text: sections.join("\n") },
        { quoted: msg }
      );
    }
  },

  ping: {
    description: "Comprueba la respuesta del bot",
    category: "general",
    premium: false,

    execute: async (sock, msg) => {
      return sock.sendMessage(msg.key.remoteJid, {
        text: "♛ PONG — DIEGO BRANDO está activo."
      });
    }
  },

  info: {
    description: "Información del bot",
    category: "general",
    premium: false,

    execute: async (sock, msg) => {
      return sock.sendMessage(msg.key.remoteJid, {
        text:
          `♛ ${BOT_NAME}\n` +
          "Versión: 1.0.0\n" +
          "Biblioteca: Baileys\n" +
          "Creador: UMBRAOFC\n" +
          `Canal: ${CHANNEL}`
      });
    }
  },

  owner: {
    description: "Muestra el owner absoluto",
    category: "general",
    premium: false,

    execute: async (sock, msg) => {
      return sock.sendMessage(msg.key.remoteJid, {
        text: `♛ OWNER ABSOLUTO ♛\n+${OWNER}`
      });
    }
  }
};
