
const fs = require("fs");
const path = require("path");

const SETTINGS_PATH = path.join(__dirname, "../database/groupSettings.json");

function loadSettings() {
  const dir = path.dirname(SETTINGS_PATH);

  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  if (!fs.existsSync(SETTINGS_PATH)) {
    fs.writeFileSync(SETTINGS_PATH, JSON.stringify({}, null, 2));
  }

  try {
    return JSON.parse(fs.readFileSync(SETTINGS_PATH, "utf8"));
  } catch {
    return {};
  }
}

function saveSettings(settings) {
  fs.writeFileSync(SETTINGS_PATH, JSON.stringify(settings, null, 2));
}

function getGroupSettings(groupId) {
  const settings = loadSettings();
  return settings[groupId] || {
    welcome: {
      enabled: false,
      message: "¡Bienvenido/a @user al grupo *@group*! Esperamos que disfrutes tu estancia."
    },
    bye: {
      enabled: false,
      message: "¡Hasta luego @user! Gracias por formar parte de *@group*."
    }
  };
}

function updateGroupSettings(groupId, data) {
  const settings = loadSettings();
  settings[groupId] = {
    ...getGroupSettings(groupId),
    ...data
  };
  saveSettings(settings);
}

function getSender(msg) {
  return (
    msg.key.participant ||
    msg.key.remoteJid ||
    ""
  ).split("@")[0].split(":")[0];
}

function isAdmin(sock, msg) {
  return sock.groupMetadata(msg.key.remoteJid)
    .then(metadata => {
      const sender = getSender(msg);
      const participant = metadata.participants.find(p =>
        p.id.split("@")[0].split(":")[0] === sender
      );
      return Boolean(participant && (participant.admin === "admin" || participant.admin === "superadmin"));
    })
    .catch(() => false);
}

function formatMessage(message, user, group) {
  return message
    .replace(/@user/g, `@${user}`)
    .replace(/@group/g, group);
}

async function executeWelcome(sock, msg, args, command) {
  const groupId = msg.key.remoteJid;

  if (!groupId.endsWith("@g.us")) {
    return sock.sendMessage(groupId, {
      text: "Este comando solo funciona en grupos."
    }, { quoted: msg });
  }

  const admin = await isAdmin(sock, msg);

  if (!admin) {
    return sock.sendMessage(groupId, {
      text: "Solo los administradores del grupo pueden usar este comando."
    }, { quoted: msg });
  }

  const settings = getGroupSettings(groupId);
  const text = args.join(" ").trim();

  if (command === "setwelcome") {
    settings.welcome.enabled = true;
    if (text) settings.welcome.message = text;
    updateGroupSettings(groupId, { welcome: settings.welcome });

    return sock.sendMessage(groupId, {
      text: `✅ Bienvenida activada.\n\nMensaje: ${settings.welcome.message}\n\nVariables: @user y @group`
    }, { quoted: msg });
  }

  if (command === "delwelcome") {
    settings.welcome.enabled = false;
    updateGroupSettings(groupId, { welcome: settings.welcome });

    return sock.sendMessage(groupId, {
      text: "❌ Bienvenida desactivada."
    }, { quoted: msg });
  }

  if (command === "welcome") {
    return sock.sendMessage(groupId, {
      text: `Bienvenida: ${settings.welcome.enabled ? "Activada" : "Desactivada"}\n\nMensaje: ${settings.welcome.message}`
    }, { quoted: msg });
  }

  if (command === "setbye") {
    settings.bye.enabled = true;
    if (text) settings.bye.message = text;
    updateGroupSettings(groupId, { bye: settings.bye });

    return sock.sendMessage(groupId, {
      text: `✅ Despedida activada.\n\nMensaje: ${settings.bye.message}\n\nVariables: @user y @group`
    }, { quoted: msg });
  }

  if (command === "delbye") {
    settings.bye.enabled = false;
    updateGroupSettings(groupId, { bye: settings.bye });

    return sock.sendMessage(groupId, {
      text: "❌ Despedida desactivada."
    }, { quoted: msg });
  }

  if (command === "bye") {
    return sock.sendMessage(groupId, {
      text: `Despedida: ${settings.bye.enabled ? "Activada" : "Desactivada"}\n\nMensaje: ${settings.bye.message}`
    }, { quoted: msg });
  }

  if (command === "testwelcome" || command === "testbye") {
    const type = command === "testwelcome" ? "welcome" : "bye";
    const metadata = await sock.groupMetadata(groupId);
    const user = getSender(msg);

    return sock.sendMessage(groupId, {
      text: formatMessage(settings[type].message, user, metadata.subject),
      mentions: [`${user}@s.whatsapp.net`]
    }, { quoted: msg });
  }
}

module.exports = {
  setwelcome: { description: "Activa y configura la bienvenida", category: "groups", execute: (sock, msg, args) => executeWelcome(sock, msg, args, "setwelcome") },
  delwelcome: { description: "Desactiva la bienvenida", category: "groups", execute: (sock, msg, args) => executeWelcome(sock, msg, args, "delwelcome") },
  welcome: { description: "Consulta la bienvenida", category: "groups", execute: (sock, msg, args) => executeWelcome(sock, msg, args, "welcome") },
  setbye: { description: "Activa y configura la despedida", category: "groups", execute: (sock, msg, args) => executeWelcome(sock, msg, args, "setbye") },
  delbye: { description: "Desactiva la despedida", category: "groups", execute: (sock, msg, args) => executeWelcome(sock, msg, args, "delbye") },
  bye: { description: "Consulta la despedida", category: "groups", execute: (sock, msg, args) => executeWelcome(sock, msg, args, "bye") },
  testwelcome: { description: "Prueba la bienvenida", category: "groups", execute: (sock, msg, args) => executeWelcome(sock, msg, args, "testwelcome") },
  testbye: { description: "Prueba la despedida", category: "groups", execute: (sock, msg, args) => executeWelcome(sock, msg, args, "testbye") }
};
