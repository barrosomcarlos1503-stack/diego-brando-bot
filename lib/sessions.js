
const fs = require("fs");
const path = require("path");
const {
  getSubBotPath,
  ensureDirectory
} = require("./subbots");

function createSession(number) {
  ensureDirectory();

  const sessionPath = getSubBotPath(number);

  if (!fs.existsSync(sessionPath)) {
    fs.mkdirSync(sessionPath, {
      recursive: true
    });
  }

  return sessionPath;
}

function sessionExists(number) {
  const sessionPath = getSubBotPath(number);

  return fs.existsSync(sessionPath);
}

function getSessionInfo(number) {
  const sessionPath = getSubBotPath(number);

  if (!fs.existsSync(sessionPath)) {
    return null;
  }

  return {
    number: String(number).replace(/\D/g, ""),
    path: sessionPath,
    created: fs.statSync(sessionPath).birthtime
  };
}

module.exports = {
  createSession,
  sessionExists,
  getSessionInfo
};
