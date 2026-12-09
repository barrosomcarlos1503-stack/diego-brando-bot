"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { normalizePhone, extractText, parseCommand } = require("../lib/utils");

test("normalizePhone accepts international digits and strips formatting", () => {
  assert.equal(normalizePhone("+54 9 376 467-2185"), "5493764672185");
  assert.equal(normalizePhone("123"), "");
});

test("parseCommand separates command and arguments", () => {
  assert.deepEqual(parseCommand(".serbot 549123456789"), {
    name: "serbot",
    args: ["549123456789"]
  });
  assert.equal(parseCommand("hola"), null);
  assert.equal(parseCommand("."), null);
});

test("extractText reads normal and ephemeral messages", () => {
  assert.equal(extractText({ message: { conversation: ".menu" } }), ".menu");
  assert.equal(extractText({ message: { ephemeralMessage: { message: { extendedTextMessage: { text: ".owner" } } } } }), ".owner");
});
