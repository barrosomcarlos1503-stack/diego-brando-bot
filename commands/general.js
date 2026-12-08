const BOT_NAME = "DIEGO BRANDO";
const OWNER = (process.env.OWNER_NUMBER || "5493764672185").replace(/\D/g, "");

module.exports = {
  menu: {
    description: "Muestra el menú principal",
    category: "general",
    premium: false,
    execute: async (sock, msg) => {
      const menu = `
╔════════════════════════════╗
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
┗━━━━━━━━━━━━━━━━

┏━━〔 OWNER 〕
┃ .addowner
┃ .delowner
┃ .owners
┃ .generartoken
┃ .delpremium
┃ .listpremium
┗━━━━━━━━━━━━━━━━

┏━━〔 PREMIUM 〕
┃ .token
┃ .premium
┗━━━━━━━━━━━━━━━━

「 DIEGO BRANDO — JOJO'S 」
      `;

      return sock.sendMessage(msg.key.remoteJid, {
        text: menu
      });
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
        text: `♛ ${BOT_NAME}\nVersión: 1.1.0\nPrefijo: ${PREFIX}\nBiblioteca: Baileys 7.1.1`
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
