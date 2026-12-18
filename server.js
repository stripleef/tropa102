const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT_DIR = __dirname;
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const ENV_PATH = path.join(ROOT_DIR, '.env');

function loadEnv(filePath) {
  if (!fs.existsSync(filePath)) return;
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIndex = line.indexOf('=');
    if (eqIndex === -1) continue;
    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

loadEnv(ENV_PATH);

const PORT = Number(process.env.PORT) || 3000;
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_REQUESTS = 5;
const bookingRateMap = new Map();

function isRateLimited(req) {
  const ip =
    (req.headers['x-forwarded-for'] || '').split(',')[0].trim() ||
    req.socket?.remoteAddress ||
    'unknown';
  const now = Date.now();
  const timestamps = (bookingRateMap.get(ip) || []).filter((t) => now - t < RATE_WINDOW_MS);
  if (timestamps.length >= RATE_MAX_REQUESTS) {
    bookingRateMap.set(ip, timestamps);
    return true;
  }
  timestamps.push(now);
  bookingRateMap.set(ip, timestamps);
  return false;
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.ico': 'image/x-icon',
};

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function readJsonBody(req, limitBytes = 32 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limitBytes) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('INVALID_JSON'));
      }
    });
    req.on('error', reject);
  });
}

async function handleBooking(req, res) {
  if (isRateLimited(req)) {
    return sendJson(res, 429, {
      ok: false,
      error: 'Слишком много заявок за короткое время. Подождите пару минут или позвоните нам.',
    });
  }

  let data;
  try {
    data = await readJsonBody(req);
  } catch (err) {
    const status = err.message === 'PAYLOAD_TOO_LARGE' ? 413 : 400;
    return sendJson(res, status, { ok: false, error: 'Некорректные данные запроса.' });
  }

  // Silent honeypot trap for spam bots
  if (String(data.website || '').trim()) {
    return sendJson(res, 200, { ok: true, message: 'Заявка отправлена диспетчеру. Скоро перезвоним!' });
  }

  const fullName = String(data.fullName || '').trim();
  const phone = String(data.phone || '').trim();
  const route = String(data.route || '').trim();
  const busName = String(data.busName || 'Не выбран').trim();
  const date = String(data.date || '').trim();
  const passengers = String(data.passengers || '').trim();
  const comment = String(data.comment || '').trim().slice(0, 1000);

  if (fullName.length < 2) {
    return sendJson(res, 400, { ok: false, error: 'Укажите имя и фамилию.' });
  }
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 10) {
    return sendJson(res, 400, { ok: false, error: 'Укажите корректный номер телефона.' });
  }
  if (route.length < 2) {
    return sendJson(res, 400, { ok: false, error: 'Укажите примерный маршрут.' });
  }

  const timestamp = new Date().toLocaleString('ru-RU', {
    timeZone: 'Asia/Yekaterinburg',
  });

  const messageLines = [
    '<b>ТРОПА102 · Новая заявка на трансфер (Уфа)</b>',
    '',
    `<b>Клиент:</b> ${escapeHtml(fullName)}`,
    `<b>Телефон:</b> ${escapeHtml(phone)}`,
    `<b>Маршрут:</b> ${escapeHtml(route)}`,
    `<b>Автобус:</b> ${escapeHtml(busName)}`,
  ];
  if (date) messageLines.push(`<b>Дата:</b> ${escapeHtml(date)}`);
  if (passengers) messageLines.push(`<b>Пассажиров:</b> ${escapeHtml(passengers)}`);
  if (comment) messageLines.push(`<b>Комментарии и пожелания:</b> ${escapeHtml(comment)}`);
  messageLines.push('', `<i>Отправлено: ${escapeHtml(timestamp)}</i>`);

  const text = messageLines.join('\n');
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!botToken || !chatId) {
    const logEntry = JSON.stringify({
      timestamp,
      fullName,
      phone,
      route,
      busName,
      date,
      passengers,
      comment,
      deliveredToTelegram: false,
    });
    fs.appendFileSync(path.join(ROOT_DIR, 'bookings.log.jsonl'), logEntry + '\n', 'utf8');
    console.log('[BOOKING DEMO]', logEntry);
    return sendJson(res, 200, {
      ok: true,
      mode: 'demo',
      message: 'Заявка принята (локальный режим: добавьте TELEGRAM_BOT_TOKEN и TELEGRAM_CHAT_ID в .env).',
    });
  }

  try {
    const tgRes = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: 'HTML',
        disable_web_page_preview: true,
      }),
    });

    const tgJson = await tgRes.json();
    if (!tgRes.ok || !tgJson.ok) {
      console.error('[TELEGRAM ERROR]', tgJson);
      return sendJson(res, 502, {
        ok: false,
        error: 'Не удалось доставить заявку в Telegram. Проверьте настройки бота.',
      });
    }

    return sendJson(res, 200, {
      ok: true,
      mode: 'telegram',
      message: 'Заявка отправлена диспетчеру. Скоро перезвоним!',
    });
  } catch (err) {
    console.error('[TELEGRAM FETCH ERROR]', err);
    return sendJson(res, 502, {
      ok: false,
      error: 'Ошибка соединения с Telegram API.',
    });
  }
}

function serveStatic(req, res, pathname) {
  const relPath = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  const filePath = path.resolve(PUBLIC_DIR, relPath);

  if (filePath !== PUBLIC_DIR && !filePath.startsWith(PUBLIC_DIR + path.sep)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Not found');
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    if (ext === '.mp4' || ext === '.webm') {
      const range = req.headers.range;
      if (range) {
        const parts = range.replace(/bytes=/, '').split('-');
        const start = parseInt(parts[0], 10);
        const end = parts[1] ? parseInt(parts[1], 10) : stats.size - 1;
        const chunkSize = end - start + 1;
        res.writeHead(206, {
          'Content-Range': `bytes ${start}-${end}/${stats.size}`,
          'Accept-Ranges': 'bytes',
          'Content-Length': chunkSize,
          'Content-Type': contentType,
        });
        return fs.createReadStream(filePath, { start, end }).pipe(res);
      }
    }

    const noCacheExts = ext === '.html' || ext === '.css' || ext === '.js';
    res.writeHead(200, {
      'Content-Type': contentType,
      'Content-Length': stats.size,
      'Cache-Control': noCacheExts ? 'no-cache, no-store, must-revalidate' : 'public, max-age=3600',
    });
    fs.createReadStream(filePath).pipe(res);
  });
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);

  if (req.method === 'POST' && url.pathname === '/api/booking') {
    return handleBooking(req, res);
  }

  if (req.method === 'GET' && url.pathname === '/api/health') {
    const videos = ['hero-1.mp4', 'hero-2.mp4']
      .filter((name) => fs.existsSync(path.join(PUBLIC_DIR, 'video', name)))
      .map((name) => `/video/${name}`);
    return sendJson(res, 200, {
      ok: true,
      telegramConfigured: Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID),
      hasHeroVideo: videos.length > 0,
      videos,
    });
  }

  if (req.method === 'GET' || req.method === 'HEAD') {
    return serveStatic(req, res, url.pathname);
  }

  res.writeHead(405);
  res.end('Method Not Allowed');
});

server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
