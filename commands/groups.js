
module.exports = {
  kick: {
    description: "Expulsa a un miembro",
    category: "groups",
    premium: false,
    execute: async (sock, msg) => {
      const from = msg.key.remoteJid;
      if (!from.endsWith("@g.us")) {
        return sock.sendMessage(from, { text: "Solo funciona en grupos." });
      }

      const metadata = await sock.groupMetadata(from);
      const bot = metadata.participants.find(p => p.id === sock.user.id);
      const sender = metadata.participants.find(
        p => p.id === (msg.key.participant || msg.key.remoteJid)
      );

      if (!bot?.admin || !sender?.admin) {
        return sock.sendMessage(from, {
          text: "Necesitas ser administrador y el bot también."
        });
      }

      const quoted = msg.message?.extendedTextMessage?.contextInfo?.participant;
      if (!quoted) {
        return sock.sendMessage(from, {
          text: "Responde al mensaje de la persona que quieres expulsar."
        });
      }

      await sock.groupParticipantsUpdate(from, [quoted], "remove");
    }
  },

  promote: {
    description: "Promueve a un administrador",
    category: "groups",
    premium: false,
    execute: async (sock, msg) => {
      const from = msg.key.remoteJid;
      if (!from.endsWith("@g.us")) return;

      const metadata = await sock.groupMetadata(from);
      const sender = metadata.participants.find(
        p => p.id === (msg.key.participant || msg.key.remoteJid)
      );
      const bot = metadata.participants.find(p => p.id === sock.user.id);

      if (!sender?.admin || !bot?.admin) {
        return sock.sendMessage(from, { text: "Faltan permisos de administrador." });
      }

      const target = msg.message?.extendedTextMessage?.contextInfo?.participant;
      if (!target) {
        return sock.sendMessage(from, { text: "Responde al mensaje del miembro." });
      }

      await sock.groupParticipantsUpdate(from, [target], "promote");
    }
  },

  demote: {
    description: "Retira la administración",
    category: "groups",
    premium: false,
    execute: async (sock, msg) => {
      const from = msg.key.remoteJid;
      if (!from.endsWith("@g.us")) return;

      const metadata = await sock.groupMetadata(from);
      const sender = metadata.participants.find(
        p => p.id === (msg.key.participant || msg.key.remoteJid)
      );
      const bot = metadata.participants.find(p => p.id === sock.user.id);

      if (!sender?.admin || !bot?.admin) {
        return sock.sendMessage(from, { text: "Faltan permisos de administrador." });
      }

      const target = msg.message?.extendedTextMessage?.contextInfo?.participant;
      if (!target) {
        return sock.sendMessage(from, { text: "Responde al mensaje del miembro." });
      }

      await sock.groupParticipantsUpdate(from, [target], "demote");
    }
  },

  tagall: {
    description: "Menciona a todos los miembros",
    category: "groups",
    premium: false,
    execute: async (sock, msg, args) => {
      const from = msg.key.remoteJid;
      if (!from.endsWith("@g.us")) return;

      const metadata = await sock.groupMetadata(from);
      const mentions = metadata.participants.map(p => p.id);

      await sock.sendMessage(from, {
        text: `♛ DIEGO BRANDO ♛\n\n${args.join(" ") || "Atención a todos."}`,
        mentions
      });
    }
  },

  hidetag: {
    description: "Menciona a todos sin mostrar la lista",
    category: "groups",
    premium: false,
    execute: async (sock, msg, args) => {
      const from = msg.key.remoteJid;
      if (!from.endsWith("@g.us")) return;

      const metadata = await sock.groupMetadata(from);
      const mentions = metadata.participants.map(p => p.id);

      await sock.sendMessage(from, {
        text: args.join(" ") || "♛ DIEGO BRANDO ♛",
        mentions
      });
    }
  }
};
      
