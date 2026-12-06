
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

function getQuotedText(msg) {
  const quoted = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
  if (!quoted) return "";

  return (
    quoted.conversation ||
    quoted.extendedTextMessage?.text ||
    quoted.imageMessage?.caption ||
    quoted.videoMessage?.caption ||
    ""
  ).trim();
}

const broadcast = {
  bc: {
    description: "Difunde un mensaje a los grupos del bot",
    category: "premium",
    premium: true,

    execute: async (sock, msg, args) => {
      const chat = msg.key.remoteJid;

      if (!chat?.endsWith("@g.us")) {
        return sock.sendMessage(chat, {
          text: "Este comando debe utilizarse desde un grupo."
        }, { quoted: msg });
      }

      const metadata = await sock.groupMetadata(chat);
      const sender = msg.key.participant;
      const botJid = sock.user?.id?.split(":")[0] + "@s.whatsapp.net";

      const senderIsAdmin = metadata.participants.some(p =>
        p.id === sender && (p.admin === "admin" || p.admin === "superadmin")
      );

      const botIsAdmin = metadata.participants.some(p =>
        p.id === botJid && (p.admin === "admin" || p.admin === "superadmin")
      );

      if (!senderIsAdmin) {
        return sock.sendMessage(chat, {
          text: "⛔ Solo los administradores del grupo pueden usar .bc."
        }, { quoted: msg });
      }

      if (!botIsAdmin) {
        return sock.sendMessage(chat, {
          text: "Necesito ser administrador de este grupo para ejecutar el broadcast."
        }, { quoted: msg });
      }

      const content = args.join(" ").trim() || getQuotedText(msg);

      if (!content) {
        return sock.sendMessage(chat, {
          text: "Uso: .bc mensaje\nTambién puedes responder a un mensaje con .bc."
        }, { quoted: msg });
      }

      if (content.length > 3000) {
        return sock.sendMessage(chat, {
          text: "El mensaje es demasiado largo. Máximo: 3000 caracteres."
        }, { quoted: msg });
      }

      let groups;

      try {
        groups = await sock.groupFetchAllParticipating();
      } catch (error) {
        console.error("[BC GROUPS]", error);

        return sock.sendMessage(chat, {
          text: "No pude obtener la lista de grupos."
        }, { quoted: msg });
      }

      const groupIds = Object.keys(groups || {})
        .filter(id => id.endsWith("@g.us"));

      if (groupIds.length === 0) {
        return sock.sendMessage(chat, {
          text: "No encontré grupos para difundir."
        }, { quoted: msg });
      }

      const report = await sock.sendMessage(chat, {
        text:
          "♛ DIEGO BRANDO — BROADCAST ♛\n\n" +
          `Grupos encontrados: ${groupIds.length}\n` +
          "Estado: iniciando..."
      }, { quoted: msg });

      let sent = 0;
      let failed = 0;

      for (const groupId of groupIds) {
        try {
          await sock.sendMessage(groupId, {
            text:
              "♛ MENSAJE DE DIEGO BRANDO ♛\n\n" +
              content
          });

          sent++;
        } catch (error) {
          failed++;
          console.error("[BC SEND]", groupId, error);
        }

        await delay(3000);
      }

      await sock.sendMessage(chat, {
        text:
          "♛ BROADCAST FINALIZADO ♛\n\n" +
          `Enviados: ${sent}\n` +
          `Fallidos: ${failed}\n` +
          `Total: ${groupIds.length}`
      }, { quoted: msg });
    }
  }
};

module.exports = broadcast;
            
