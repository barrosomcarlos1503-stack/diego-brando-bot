
const fs = require("fs");
const path = require("path");

const SESSION_DIR = path.resolve(process.env.SUBBOT_SESSION_DIR || path.join(process.env.DATA_DIR || path.join(__dirname, "../data"), "subbot_sessions"));

function ensureDirectory() {
  if (!fs.existsSync(SESSION_DIR)) {
    fs.mkdirSync(SESSION_DIR, { recursive: true });
  }
}

function getSubBotPath(number) {
  const safeNumber = String(number).replace(/\D/g, "");

  if (!safeNumber || safeNumber.length < 8) {
    throw new Error("Número inválido");
  }

  return path.join(SESSION_DIR, safeNumber);
}

function listSubBots() {
  ensureDirectory();

  return fs.readdirSync(SESSION_DIR, {
    withFileTypes: true
  })
  .filter(entry => entry.isDirectory())
  .map(entry => entry.name);
}

function removeSubBot(number) {
  const sessionPath = getSubBotPath(number);

  if (fs.existsSync(sessionPath)) {
    fs.rmSync(sessionPath, {
      recursive: true,
      force: true
    });
    return true;
  }

  return false;
}

module.exports = {
  SESSION_DIR,
  ensureDirectory,
  getSubBotPath,
  listSubBots,
  removeSubBot
};
