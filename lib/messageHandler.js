const { getGroupSettings } = require("./groupSettings");

const PREFIXES = [".", "!", "/", "#", "-", "+"];

function getText(message) {
  const msg = message?.message || {};

  return (
    msg.conversation ||
    msg.extendedTextMessage?.text ||
    msg.imageMessage?.caption ||
    msg.videoMessage?.caption ||
    msg.documentMessage?.caption ||
    ""
  ).trim();
}

function parseCommand(text) {
  if (!text) return null;

  const prefix = PREFIXES.find(p => text.startsWith(p));
  let content;

  if (prefix) {
    content = text.slice(prefix.length).trim();
  } else if (/^menu(?:\s|$)/i.test(text)) {
    content = text.trim();
  } else {
    return null;
  }

  const parts = content.split(/\s+/);
  const name = (parts.shift() || "").toLowerCase();

  if (!name) return null;

  return {
    name,
    args: parts,
    prefix: prefix || ""
  };
}

async function handleMessage(sock, msg, commands, options = {}) {
  try {
    if (!msg?.message || msg.key?.fromMe) return;

    const chat = msg.key?.remoteJid;

    if (!chat || chat === "status@broadcast") return;

    const text = getText(msg);
    const parsed = parseCommand(text);

    if (!parsed) return;

    const { name, args, prefix } = parsed;

    console.log(`[COMANDO] ${prefix}${name} | ${chat}`);

    const command = commands.getCommand(name);

    if (!command || typeof command.execute !== "function") {
      await sock.sendMessage(chat, {
        text: `⚠️ El comando ${prefix}${name} no existe.`
      }, { quoted: msg });

      return;
    }

    if (command.premium) {
      const absoluteOwner =
        typeof options.isAbsoluteOwner === "function" &&
        options.isAbsoluteOwner(msg);

      const premiumActive =
        typeof options.hasPremium === "function" &&
        options.hasPremium(msg);

      const subBotOwner =
        typeof options.isSubBotOwner === "function" &&
        options.isSubBotOwner(msg);

      if (!absoluteOwner && !premiumActive && !subBotOwner) {
        await sock.sendMessage(chat, {
          text:
            "♛ Este comando es exclusivo para usuarios Premium.\n\n" +
            "Usa .premium para consultar tu estado."
        }, { quoted: msg });

        return;
      }
    }

    await command.execute(sock, msg, args, options);

  } catch (error) {
    console.error("[MESSAGE HANDLER]", error);

    const chat = msg?.key?.remoteJid;

    if (chat) {
      await sock.sendMessage(chat, {
        text: "❌ Ocurrió un error al ejecutar el comando."
      }).catch(() => {});
    }
  }
}

function getParticipantData(participant) {
  if (typeof participant === "string") {
    return {
      jid: participant,
      phone: participant.split("@")[0].split(":")[0]
    };
  }

  if (!participant || typeof participant !== "object") {
    return null;
  }

  const jid =
    participant.id ||
    participant.jid ||
    participant.lid ||
    "";

  const phone = String(
    participant.phoneNumber ||
    (jid.includes("@s.whatsapp.net")
      ? jid.split("@")[0]
      : "")
  ).replace(/\D/g, "");

  const mentionJid = jid.includes("@")
    ? jid
    : phone
      ? `${phone}@s.whatsapp.net`
      : "";

  return {
    jid: mentionJid,
    phone: phone || jid.split("@")[0].split(":")[0]
  };
}

async function handleGroupParticipantsUpdate(sock, update) {
  try {
    const { id, participants, action } = update;

    if (!id || !id.endsWith("@g.us")) return;
    if (!["add", "remove"].includes(action)) return;

    const settings = getGroupSettings(id);
    const metadata = await sock.groupMetadata(id);
    const groupName = metadata.subject || "este grupo";

    for (const participant of participants || []) {
      const data = getParticipantData(participant);

      if (!data?.phone || !data.jid) continue;

      const type = action === "add" ? "welcome" : "bye";
      const config = settings[type];

      if (!config?.enabled) continue;

      const message = (config.message || "")
        .replace(/@user/g, `@${data.phone}`)
        .replace(/@group/g, groupName);

      if (!message.trim()) continue;

      await sock.sendMessage(id, {
        text: message,
        mentions: [data.jid]
      });
    }

  } catch (error) {
    console.error("[GROUP PARTICIPANTS UPDATE]", error);
  }
}

module.exports = {
  getText,
  parseCommand,
  handleMessage,
  handleGroupParticipantsUpdate
};
    
