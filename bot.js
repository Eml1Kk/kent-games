const crypto = require('crypto');
const express = require('express');
const { Bot, InlineKeyboard, webhookCallback } = require('grammy');

// Якщо сервер має https-адресу — бот працює через вебхук (Telegram сам будить сервер на Render).
// Локально (http) — через long polling.
module.exports = function startBot({ app, token, publicUrl, onUsername }) {
  const bot = new Bot(token);
  const appUrl = room => publicUrl + (room ? `/?room=${encodeURIComponent(room)}` : '/');
  const useWebhook = publicUrl.startsWith('https://') && process.env.BOT_POLLING !== '1';
  const secret = crypto.createHash('sha256').update(token).digest('hex').slice(0, 40);
  const hookPath = '/tg-webhook';

  bot.command('start', async ctx => {
    const room = (ctx.match || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (room) {
      return ctx.reply(`${ctx.from.first_name}, тебе кличуть зіграти! Тисни й заходь у кімнату ${room}.`, {
        reply_markup: new InlineKeyboard().webApp('Зайти в гру', appUrl(room)),
      });
    }
    return ctx.reply('14 ігор на двох: дурак, 21, морський бій, шахи, аерохокей, реакція, канат і ще купа. Відкривай, обирай гру і кидай кенту запрошення.', {
      reply_markup: new InlineKeyboard().webApp('Грати', appUrl()),
    });
  });
  bot.command('play', ctx => ctx.reply('Погнали:', { reply_markup: new InlineKeyboard().webApp('Грати', appUrl()) }));
  bot.on('message', ctx => ctx.reply('Тисни «Грати» внизу або напиши /play.', { reply_markup: new InlineKeyboard().webApp('Грати', appUrl()) }));
  bot.catch(e => console.error('Помилка бота:', e.message));

  // Нагадування «твій хід»: пише лише тим, хто хоч раз натискав Start у боті (інакше Telegram не дозволить)
  const notify = (chatId, text, room) => bot.api.sendMessage(chatId, text, {
    reply_markup: new InlineKeyboard().webApp('Зайти в гру', appUrl(room)),
    disable_notification: false,
  }).then(() => true, e => { console.log('Нагадування не надіслано:', e.description || e.message); return false; });

  if (useWebhook) {
    app.post(hookPath,
      (req, res, next) => (req.get('X-Telegram-Bot-Api-Secret-Token') === secret ? next() : res.sendStatus(401)),
      express.json(), webhookCallback(bot, 'express', { secretToken: secret }));
  }

  (async () => {
    try {
      await bot.init();
      onUsername(bot.botInfo.username);
      if (publicUrl.startsWith('https://')) {
        await bot.api.setChatMenuButton({ menu_button: { type: 'web_app', text: 'Грати', web_app: { url: appUrl() } } });
      } else {
        console.log('PUBLIC_URL не https — Telegram не відкриє Mini App. Для тесту використай cloudflared.');
      }
      await bot.api.setMyCommands([{ command: 'play', description: 'Відкрити ігри' }]);
      await bot.api.setMyDescription('Ігри на двох прямо в Telegram: дурак, 21, бики і корови, морський бій, шахи, шашки, аерохокей, реакція, канат, 4 в ряд, реверсі, крапки, камінь-ножиці-папір, п’ять у ряд, хрестики-нолики. Стіл на вечір зі спільним рахунком, а як кент походив — бот нагадає.').catch(() => {});
      if (useWebhook) {
        await bot.api.setWebhook(publicUrl + hookPath, { secret_token: secret, drop_pending_updates: false });
        console.log(`Бот @${bot.botInfo.username} працює через вебхук`);
      } else {
        await bot.api.deleteWebhook();
        bot.start({ onStart: () => console.log(`Бот @${bot.botInfo.username} працює (polling)`) });
      }
    } catch (e) {
      console.error('Не вдалося запустити бота:', e.message);
    }
  })();
  return { notify };
};
