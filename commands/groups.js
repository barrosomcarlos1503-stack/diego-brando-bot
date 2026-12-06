function getSenderIds(msg) {
  const key = msg?.key || {};

  return [
    key.participant,
    key.participantAlt,
    key.remoteJidAlt,
    key.remoteJid
  ].filter(Boolean);
}

function normalizeNumber(jid) {
  if (typeof jid !== "string") return "";

  if (
    !jid.endsWith("@s.whatsapp.net") &&
    !jid.endsWith("@c.us")
  ) {
    return "";
  }

  return jid.split("@")[0].split(":")[0].replace(/\D/g, "");
}

function sameParticipant(participant, candidates) {
  const ids = [
    participant?.id,
    participant?.phoneNumber,
    participant?.jid
  ].filter(Boolean);

  return ids.some(id =>
    candidates.some(candidate => {
      if (id === candidate) return true;

      const a = normalizeNumber(id);
      const b = normalizeNumber(candidate);

      return a && b && a === b;
    })
  );
}

async function getGroupPermissions(sock, msg) {
  const from = msg?.key?.remoteJid;

  if (!from || !from.endsWith("@g.us")) {
    await sock.sendMessage(from || "", {
      text: "Este comando solo funciona en grupos."
    });
    return null;
  }

  try {
    const metadata = await sock.groupMetadata(from);
    const participants = metadata.participants || [];

    const senderIds = getSenderIds(msg);
    const sender = participants.find(p =>
      sameParticipant(p, senderIds)
    );

    const botIds = [
      sock.user?.id,
      sock.user?.lid
    ].filter(Boolean);

    const bot = participants.find(p =>
      sameParticipant(p, botIds)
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

    return { from, metadata, participants };
  } catch (error) {
    console.error("[GROUP PERMISSIONS]", error);

    await sock.sendMessage(from, {
      text: "❌ No pude comprobar los permisos del grupo."
    });

    return null;
  }
}

function getTargetCandidates(msg, args = []) {
  const context = msg?.message?.extendedTextMessage?.contextInfo || {};

  const candidates = [];

  if (context.participant) {
    candidates.push(context.participant);
  }

  if (Array.isArray(context.mentionedJid)) {
    candidates.push(...context.mentionedJid);
  }

  for (const arg of args) {
    const cleaned = String(arg).replace(/[^0-9]/g, "");

    if (cleaned.length >= 8 && cleaned.length <= 15) {
      candidates.push(`${cleaned}@s.whatsapp.net`);
    }
  }

  return [...new Set(candidates)];
}

async function getTarget(sock, msg, group, args = []) {
  const candidates = getTargetCandidates(msg, args);

  if (!candidates.length) {
    await sock.sendMessage(group.from, {
      text: [
        "Debes indicar a quién quieres seleccionar.",
        "",
        "Puedes:",
        "• Responder a su mensaje.",
        "• Mencionarlo.",
        "• Escribir su número."
      ].join("\n")
    });

    return null;
  }

  const target = group.participants.find(p =>
    sameParticipant(p, candidates)
  );

  if (!target) {
    await sock.sendMessage(group.from, {
      text: "❌ No encontré a esa persona entre los miembros del grupo."
    });

    return null;
  }

  return target.id;
}

async function updateParticipant(sock, msg, action, args = []) {
  const group = await getGroupPermissions(sock, msg);
  if (!group) return;

  const target = await getTarget(sock, msg, group, args);
  if (!target) return;

  try {
    await sock.groupParticipantsUpdate(
      group.from,
      [target],
      action
    );

    const messages = {
      remove: "✅ Miembro expulsado correctamente.",
      promote: "✅ Miembro promovido a administrador.",
      demote: "✅ Administración retirada correctamente."
    };

    await sock.sendMessage(group.from, {
      text: messages[action] || "✅ Acción completada."
    });
  } catch (error) {
    console.error(`[GROUP ${action.toUpperCase()}]`, error);

    await sock.sendMessage(group.from, {
      text: "❌ No se pudo completar la acción. Comprueba los permisos del bot."
    });
  }
}

module.exports = {
  kick: {
    description: "Expulsa a un miembro",
    category: "groups",
    premium: false,

    execute: async (sock, msg, args) => {
      return updateParticipant(sock, msg, "remove", args);
    }
  },

  promote: {
    description: "Promueve a un administrador",
    category: "groups",
    premium: false,

    execute: async (sock, msg, args) => {
      return updateParticipant(sock, msg, "promote", args);
    }
  },

  demote: {
    description: "Retira la administración",
    category: "groups",
    premium: false,

    execute: async (sock, msg, args) => {
      return updateParticipant(sock, msg, "demote", args);
    }
  },

  tagall: {
    description: "Menciona a todos los miembros",
    category: "groups",
    premium: false,

    execute: async (sock, msg, args) => {
      const group = await getGroupPermissions(sock, msg);
      if (!group) return;

      const mentions = group.participants.map(p => p.id);

      try {
        await sock.sendMessage(group.from, {
          text:
            `♛ DIEGO BRANDO ♛\n\n` +
            `${args.join(" ") || "Atención a todos."}`,
          mentions
        });
      } catch (error) {
        console.error("[GROUP TAGALL]", error);

        await sock.sendMessage(group.from, {
          text: "❌ No pude mencionar a todos."
        });
      }
    }
  },

  hidetag: {
    description: "Menciona a todos sin mostrar la lista",
    category: "groups",
    premium: false,

    execute: async (sock, msg, args) => {
      const group = await getGroupPermissions(sock, msg);
      if (!group) return;

      const mentions = group.participants.map(p => p.id);

      try {
        await sock.sendMessage(group.from, {
          text: args.join(" ") || "♛ DIEGO BRANDO ♛",
          mentions
        });
      } catch (error) {
        console.error("[GROUP HIDETAG]", error);

        await sock.sendMessage(group.from, {
          text: "❌ No pude realizar la mención."
        });
      }
    }
  }
};
                           
