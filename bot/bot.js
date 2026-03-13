const { Telegraf, Markup } = require("telegraf");
const User = require("../models/User");
const Order = require("../models/Order");
const {
  roleKeyboard,
  serviceKeyboard,
  contactKeyboard,
  removeKeyboard
} = require("../utils/keyboards");
const {
  createOrder,
  findMatchingMasters
} = require("../services/orderService");

const bot = new Telegraf(process.env.BOT_TOKEN);

function normalizeService(text = "") {
  const value = text.toLowerCase().trim();

  if (value === "santexnik") return "santexnik";
  if (value === "elektrik") return "elektrik";
  if (value === "konditsioner") return "konditsioner";

  return "";
}

function serviceLabel(service) {
  if (service === "santexnik") return "Santexnik";
  if (service === "elektrik") return "Elektrik";
  if (service === "konditsioner") return "Konditsioner";
  return service;
}

async function getOrCreateUser(ctx) {
  const telegramId = ctx.from.id;

  let user = await User.findOne({ telegramId });

  if (!user) {
    user = await User.create({
      telegramId,
      fullName: `${ctx.from.first_name || ""} ${ctx.from.last_name || ""}`.trim()
    });
  }

  return user;
}

bot.start(async (ctx) => {
  await getOrCreateUser(ctx);

  await ctx.reply(
    "Assalomu alaykum!\n\nSiz kim sifatida foydalanmoqchisiz?",
    roleKeyboard()
  );
});

bot.hears("Usta", async (ctx) => {
  const user = await getOrCreateUser(ctx);

  user.role = "master";
  user.step = "master_full_name";
  await user.save();

  await ctx.reply("Ism familiyangizni kiriting:", removeKeyboard());
});

bot.hears("Mijoz", async (ctx) => {
  const user = await getOrCreateUser(ctx);

  user.role = "client";
  user.step = "client_service";
  await user.save();

  await ctx.reply("Qaysi xizmat kerak?", serviceKeyboard());
});

bot.on("contact", async (ctx) => {
  const user = await getOrCreateUser(ctx);

  if (!ctx.message.contact || !ctx.message.contact.phone_number) {
    return ctx.reply("Telefon raqam olinmadi, qayta urinib ko‘ring.");
  }

  user.phone = ctx.message.contact.phone_number;

  if (user.role === "master" && user.step === "master_phone") {
    user.step = "master_service";
    await user.save();

    return ctx.reply("Qaysi xizmatni qilasiz?", serviceKeyboard());
  }

  await user.save();
  return ctx.reply("Telefon qabul qilindi.");
});

bot.on("text", async (ctx) => {
  const text = ctx.message.text;
  const user = await getOrCreateUser(ctx);

  if (text === "/start") return;

  if (user.role === "master") {
    if (user.step === "master_full_name") {
      user.fullName = text;
      user.step = "master_phone";
      await user.save();

      return ctx.reply(
        "Telefon raqamingizni yuboring:",
        contactKeyboard()
      );
    }

    if (user.step === "master_service") {
      const service = normalizeService(text);

      if (!service) {
        return ctx.reply("Xizmatni tugmalardan tanlang:", serviceKeyboard());
      }

      user.service = service;
      user.step = "master_district";
      await user.save();

      return ctx.reply("Qaysi tumanda ishlaysiz? Masalan: Chilonzor");
    }

    if (user.step === "master_district") {
      user.district = text.trim();
      user.step = "";
      await user.save();

      return ctx.reply(
        `Siz muvaffaqiyatli ro‘yxatdan o‘tdingiz.\n\n` +
        `Ism: ${user.fullName}\n` +
        `Telefon: ${user.phone}\n` +
        `Xizmat: ${serviceLabel(user.service)}\n` +
        `Tuman: ${user.district}`,
        removeKeyboard()
      );
    }
  }

  if (user.role === "client") {
    if (user.step === "client_service") {
      const service = normalizeService(text);

      if (!service) {
        return ctx.reply("Xizmatni tugmalardan tanlang:", serviceKeyboard());
      }

      user.service = service;
      user.step = "client_address";
      await user.save();

      return ctx.reply("Manzilni kiriting. Masalan: Chilonzor 12-kvartal, 19-uy");
    }

    if (user.step === "client_address") {
      user.step = "client_description";
      user.district = text.trim();
      await user.save();

      user._tempAddress = text.trim();

      return ctx.reply("Muammoni qisqacha yozing. Masalan: kran oqyapti");
    }

    if (user.step === "client_description") {
      const address = user.district;
      const description = text.trim();

      const order = await createOrder({
        clientTelegramId: user.telegramId,
        service: user.service,
        address,
        district: user.district,
        description
      });

      const masters = await findMatchingMasters(user.service, user.district);

      if (!masters.length) {
        user.step = "";
        await user.save();

        return ctx.reply(
          "Hozircha mos ustalar topilmadi. Keyinroq qayta urinib ko‘ring.",
          removeKeyboard()
        );
      }

      for (const master of masters) {
        try {
          await ctx.telegram.sendMessage(
            master.telegramId,
            `🔔 Yangi buyurtma\n\n` +
              `Xizmat: ${serviceLabel(order.service)}\n` +
              `Manzil: ${order.address}\n` +
              `Izoh: ${order.description}\n\n` +
              `Buyurtma ID: ${order._id}`,
            Markup.inlineKeyboard([
              [Markup.button.callback(`✅ Qabul qilish`, `accept_${order._id}`)]
            ])
          );
        } catch (error) {
          console.log(`Ustaga yuborilmadi: ${master.telegramId}`, error.message);
        }
      }

      user.step = "";
      await user.save();

      return ctx.reply(
        "Buyurtmangiz ustalarga yuborildi. Tez orada siz bilan bog‘lanishadi.",
        removeKeyboard()
      );
    }
  }

  return ctx.reply("Iltimos, /start bosing va jarayonni qayta boshlang.");
});

bot.action(/^accept_(.+)$/, async (ctx) => {
  try {
    const orderId = ctx.match[1];
    const masterTelegramId = ctx.from.id;

    const master = await User.findOne({ telegramId: masterTelegramId });

    if (!master || master.role !== "master") {
      return ctx.answerCbQuery("Siz usta emassiz");
    }

    const order = await Order.findById(orderId);

    if (!order) {
      return ctx.answerCbQuery("Buyurtma topilmadi");
    }

    if (order.status !== "pending") {
      return ctx.answerCbQuery("Bu buyurtma allaqachon olingan");
    }

    order.status = "accepted";
    order.masterTelegramId = masterTelegramId;
    await order.save();

    await ctx.editMessageReplyMarkup({ inline_keyboard: [] });
    await ctx.reply(`Siz buyurtmani qabul qildingiz.\nBuyurtma ID: ${order._id}`);

    await ctx.telegram.sendMessage(
      order.clientTelegramId,
      `✅ Usta topildi!\n\n` +
      `Usta: ${master.fullName}\n` +
      `Telefon: ${master.phone}\n` +
      `Xizmat: ${serviceLabel(master.service)}`
    );

    return ctx.answerCbQuery("Buyurtma sizga biriktirildi");
  } catch (error) {
    console.error("accept action error:", error.message);
    return ctx.answerCbQuery("Xatolik yuz berdi");
  }
});

bot.catch((err) => {
  console.error("Bot xatoligi:", err);
});

module.exports = bot;