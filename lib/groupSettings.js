const fs = require("fs");
const path = require("path");

const DB_PATH = path.join(__dirname, "../database/groupSettings.json");

function ensureDatabase() {
  const directory = path.dirname(DB_PATH);

  if (!fs.existsSync(directory)) {
    fs.mkdirSync(directory, { recursive: true });
  }

  if (!fs.existsSync(DB_PATH)) {
    fs.writeFileSync(DB_PATH, JSON.stringify({}, null, 2));
  }
}

function getAllSettings() {
  ensureDatabase();

  try {
    return JSON.parse(fs.readFileSync(DB_PATH, "utf8"));
  } catch (error) {
    console.error("Error leyendo configuraciones:", error);
    return {};
  }
}

function getGroupSettings(groupId) {
  const database = getAllSettings();

  return database[groupId] || {
    welcome: {
      enabled: false,
      message: "¡Bienvenido/a @user al grupo @group!"
    },
    bye: {
      enabled: false,
      message: "¡Hasta luego @user!"
    }
  };
}

function saveGroupSettings(groupId, settings) {
  if (!groupId || !settings) {
    throw new Error("Faltan datos para guardar la configuración.");
  }

  const database = getAllSettings();

  database[groupId] = settings;

  ensureDatabase();

  fs.writeFileSync(
    DB_PATH,
    JSON.stringify(database, null, 2),
    "utf8"
  );

  return true;
}

function updateGroupSettings(groupId, section, data) {
  if (!["welcome", "bye"].includes(section)) {
    throw new Error("Sección de configuración inválida.");
  }

  const settings = getGroupSettings(groupId);

  settings[section] = {
    ...settings[section],
    ...data
  };

  saveGroupSettings(groupId, settings);

  return settings;
}

function deleteGroupSettings(groupId) {
  const database = getAllSettings();

  if (database[groupId]) {
    delete database[groupId];
    fs.writeFileSync(DB_PATH, JSON.stringify(database, null, 2), "utf8");
  }

  return true;
}

module.exports = {
  getAllSettings,
  getGroupSettings,
  saveGroupSettings,
  updateGroupSettings,
  deleteGroupSettings
};
