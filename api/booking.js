function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method Not Allowed' });
  }

  const data = req.body || {};
  if (String(data.website || '').trim()) {
    return res.status(200).json({ ok: true, message: 'Заявка отправлена!' });
  }

  const fullName = String(data.fullName || '').trim();
  const phone = String(data.phone || '').trim();
  const route = String(data.route || '').trim();
  const busName = String(data.busName || 'Не выбран').trim();
  const date = String(data.date || '').trim();
  const passengers = String(data.passengers || '').trim();
  const comment = String(data.comment || '').trim().slice(0, 1000);

  if (fullName.length < 2) {
    return res.status(400).json({ ok: false, error: 'Укажите имя и фамилию.' });
  }
  if (phone.replace(/\D/g, '').length < 10) {
    return res.status(400).json({ ok: false, error: 'Укажите корректный номер телефона.' });
  }
  if (route.length < 2) {
    return res.status(400).json({ ok: false, error: 'Укажите примерный маршрут.' });
  }

  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!botToken || !chatId) {
    return res.status(503).json({
      ok: false,
      error: 'Telegram-бот ещё не подключён в переменных окружения.',
    });
  }

  const timestamp = new Date().toLocaleString('ru-RU', {
    timeZone: 'Asia/Yekaterinburg',
  });

  const lines = [
    '<b>ТРОПА102 · Новая заявка на трансфер (Уфа)</b>',
    '',
    `<b>Клиент:</b> ${escapeHtml(fullName)}`,
    `<b>Телефон:</b> ${escapeHtml(phone)}`,
    `<b>Маршрут:</b> ${escapeHtml(route)}`,
    `<b>Автобус:</b> ${escapeHtml(busName)}`,
  ];
  if (date) lines.push(`<b>Дата:</b> ${escapeHtml(date)}`);
  if (passengers) lines.push(`<b>Пассажиров:</b> ${escapeHtml(passengers)}`);
  if (comment) lines.push(`<b>Комментарии и пожелания:</b> ${escapeHtml(comment)}`);
  lines.push('', `<i>Отправлено: ${escapeHtml(timestamp)}</i>`);

  try {
    const tgRes = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: lines.join('\n'),
        parse_mode: 'HTML',
        disable_web_page_preview: true,
      }),
    });
    const tgJson = await tgRes.json();
    if (!tgRes.ok || !tgJson.ok) {
      return res.status(502).json({ ok: false, error: 'Ошибка отправки в Telegram.' });
    }
    return res.status(200).json({ ok: true, message: 'Заявка отправлена диспетчеру. Скоро перезвоним!' });
  } catch {
    return res.status(502).json({ ok: false, error: 'Ошибка соединения с Telegram API.' });
  }
}
