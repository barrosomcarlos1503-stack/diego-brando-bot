
const general = require("./general");
const owner = require("./owner");
const premium = require("./premium");
const groups = require("./groups");
const tools = require("./tools");
const fun = require("./fun");
const anime = require("./anime");

const commands = {
  ...general,
  ...owner,
  ...premium,
  ...groups,
  ...tools,
  ...fun,
  ...anime
};

function getCommand(name) {
  return commands[name.toLowerCase()] || null;
}

function getAllCommands() {
  return commands;
}

function getCommandsByCategory(category) {
  return Object.entries(commands)
    .filter(([_, command]) => command.category === category)
    .map(([name, command]) => ({
      name,
      description: command.description,
      premium: command.premium
    }));
}

module.exports = {
  commands,
  getCommand,
  getAllCommands,
  getCommandsByCategory
};
