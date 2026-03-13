const { Markup } = require("telegraf");

function roleKeyboard() {
  return Markup.keyboard([["Mijoz", "Usta"]]).resize();
}

function serviceKeyboard() {
  return Markup.keyboard([
    ["Santexnik"],
    ["Elektrik"],
    ["Konditsioner"]
  ]).resize();
}

function contactKeyboard() {
  return Markup.keyboard([
    [Markup.button.contactRequest("📞 Telefon yuborish")]
  ]).resize();
}

function removeKeyboard() {
  return Markup.removeKeyboard();
}

module.exports = {
  roleKeyboard,
  serviceKeyboard,
  contactKeyboard,
  removeKeyboard
};