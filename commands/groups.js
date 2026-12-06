
function getSender(msg) {
  return msg.key.participant || msg.key.remoteJid;
}

function getQuoted(msg) {
  return msg.message?.extendedTextMessage?.contextInfo?.participant;
}

async function getGroupPermissions(sock, msg) {
  const from = msg.key.remoteJid;

  if (!from?.endsWith("@g.us")) {
    await sock.sendMessage(from, {
      text: "Este comando solo funciona en grupos."
    });
    return null;
  }

  const metadata = await sock.groupMetadata(from);
  const participants = metadata.participants;

  const sender = participants.find(p => p.id === getSender(msg));
  const botId = sock.user.id.split(":")[0];
  const bot = participants.find(
    p => p.id.split(":")[0] === botId
  );

  if (!sender?.admin) {
    await sock.sendMessage(from, {
      text: "⛔ Necesitas ser administrador del grupo."
    });
    return null;
  }

  if (!bot?.admin) {
    await sock.sendMessage(from, {
      text: "⛔ Necesito ser administrador del grupo."
    });
    return null;
  }

  return { from, metadata };
}

module.exports = {
  kick: {
    description: "Expulsa a un miembro",
    category: "groups",
    premium: false,
    execute: async (sock, msg) => {
      const group = await getGroupPermissions(sock, msg);
      if (!group) return;

      const target = getQuoted(msg);

      if (!target) {
        return sock.sendMessage(group.from, {
          text: "Responde al mensaje de la persona que quieres expulsar."
        });
      }

      await sock.groupParticipantsUpdate(
        group.from,
        [target],
        "remove"
      );
    }
  },

  promote: {
    description: "Promueve a un administrador",
    category: "groups",
    premium: false,
    execute: async (sock, msg) => {
      const group = await getGroupPermissions(sock, msg);
      if (!group) return;

      const target = getQuoted(msg);

      if (!target) {
        return sock.sendMessage(group.from, {
          text: "Responde al mensaje del miembro."
        });
      }

      await sock.groupParticipantsUpdate(
        group.from,
        [target],
        "promote"
      );
    }
  },

  demote: {
    description: "Retira la administración",
    category: "groups",
    premium: false,
    execute: async (sock, msg) => {
      const group = await getGroupPermissions(sock, msg);
      if (!group) return;

      const target = getQuoted(msg);

      if (!target) {
        return sock.sendMessage(group.from, {
          text: "Responde al mensaje del miembro."
        });
      }

      await sock.groupParticipantsUpdate(
        group.from,
        [target],
        "demote"
      );
    }
  },

  tagall: {
    description: "Menciona a todos los miembros",
    category: "groups",
    premium: false,
    execute: async (sock, msg, args) => {
      const group = await getGroupPermissions(sock, msg);
      if (!group) return;

      const mentions = group.metadata.participants.map(p => p.id);

      await sock.sendMessage(group.from, {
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
      const group = await getGroupPermissions(sock, msg);
      if (!group) return;

      const mentions = group.metadata.participants.map(p => p.id);

      await sock.sendMessage(group.from, {
        text: args.join(" ") || "♛ DIEGO BRANDO ♛",
        mentions
      });
    }
  }
};
    
