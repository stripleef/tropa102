const header = document.getElementById('siteHeader');

// Sticky header transition
function syncHeader() {
  if (window.scrollY > 48) {
    header.classList.add('is-scrolled');
  } else {
    header.classList.remove('is-scrolled');
  }
}
window.addEventListener('scroll', syncHeader, { passive: true });
syncHeader();

// Smooth scroll reveal
const revealEls = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );
  revealEls.forEach((el) => observer.observe(el));
} else {
  revealEls.forEach((el) => el.classList.add('is-visible'));
}

// Sequential Hero Videos: hero-1.mp4 -> hero-2.mp4 (23.mp4) -> hero-1.mp4 ...
const videos = [
  document.getElementById('heroVideo1'),
  document.getElementById('heroVideo2'),
];

function playHeroVideo(index) {
  videos.forEach((vid, idx) => {
    if (!vid) return;
    if (idx === index) {
      vid.currentTime = 0;
      vid.classList.add('is-active');
      vid.play().catch(() => {});
    } else {
      vid.classList.remove('is-active');
      vid.pause();
    }
  });
}

videos.forEach((vid, idx) => {
  if (!vid) return;
  vid.addEventListener('ended', () => {
    const next = (idx + 1) % videos.length;
    playHeroVideo(next);
  });
});

// 01 / Flagship Fleet Configurator
const FLEET_DATA = {
  crafter: {
    kicker: 'ЭКСПЕДИЦИОННЫЙ КЛАСС',
    name: 'Volkswagen Crafter',
    busValue: 'Volkswagen Crafter (до 20 мест, с прицепом)',
    desc: 'Лучший выбор для сплавов, горных походов и дальних выездов: вместительный крытый прицеп забирает на себя катамараны, палатки и крупные рюкзаки, оставляя салон свободным.',
    photos: [
      { label: 'Снаружи', src: './images/crafter-forest.jpg' },
      { label: 'Салон', src: './images/crafter-interior.jpg' },
    ],
    specs: [
      ['Вместимость', 'до 20 пассажиров'],
      ['Багаж', 'Крытый прицеп + верхние полки'],
      ['Салон', 'Кожаные кресла, ремни, климат'],
      ['Подходит для', 'Сплавов, межгорода, больших групп'],
    ],
  },
  sprinter: {
    kicker: 'ТУРИСТИЧЕСКИЙ КЛАСС',
    name: 'Mercedes-Benz Sprinter',
    busValue: 'Mercedes-Benz Sprinter (до 20 мест)',
    desc: 'Надёжный туристический микроавтобус для заброски к рекам, горным маршрутам, санаториям и базам отдыха. Уютный салон со шторками, люком и отопителем.',
    photos: [
      { label: 'Снаружи', src: './images/sprinter-river.jpg' },
      { label: 'Салон', src: './images/sprinter-interior.jpg' },
    ],
    specs: [
      ['Вместимость', 'до 20 пассажиров'],
      ['Оснащение', 'Шторки, люк, дополнительная печка'],
      ['Салон', 'Удобные туристические кресла'],
      ['Подходит для', 'Гор, сплавов, баз отдыха, РФ'],
    ],
  },
  boxer: {
    kicker: 'ТРАНСФЕР И МЕЖГОРОД',
    name: 'Peugeot Boxer',
    busValue: 'Peugeot Boxer (до 20 мест)',
    desc: 'Практичный и комфортный вариант с кондиционером на крыше для корпоративных поездок, встреч делегаций в аэропорту Уфы, командировок и выездов в соседние города.',
    photos: [{ label: 'Снаружи', src: './images/boxer-exterior.jpg' }],
    specs: [
      ['Вместимость', 'до 20 пассажиров'],
      ['Климат', 'Кондиционер на весь салон'],
      ['Подача', 'Аэропорт, вокзалы, адреса Уфы'],
      ['Подходит для', 'Делегаций, межгорода, турбаз'],
    ],
  },
};

const fleetTabs = document.querySelectorAll('.fleet-tab');
const showcaseMainImg = document.getElementById('showcaseMainImg');
const showcaseThumbs = document.getElementById('showcaseThumbs');
const showcaseKicker = document.getElementById('showcaseKicker');
const showcaseName = document.getElementById('showcaseName');
const showcaseDesc = document.getElementById('showcaseDesc');
const showcaseSpecs = document.getElementById('showcaseSpecs');
const selectShowcaseBusBtn = document.getElementById('selectShowcaseBusBtn');

const VEHICLE_KEYS = ['crafter', 'sprinter', 'boxer'];
let currentVehicleIndex = 0;

function renderVehicle(key) {
  const v = FLEET_DATA[key];
  if (!v) return;
  currentVehicleIndex = VEHICLE_KEYS.indexOf(key);

  fleetTabs.forEach((t) => {
    const active = t.dataset.vehicle === key;
    t.classList.toggle('is-active', active);
    t.setAttribute('aria-selected', String(active));
  });

  showcaseKicker.textContent = v.kicker;
  showcaseName.textContent = v.name;
  showcaseDesc.textContent = v.desc;
  selectShowcaseBusBtn.dataset.busValue = v.busValue;

  showcaseSpecs.innerHTML = v.specs
    .map(
      ([label, val]) =>
        `<div class="spec-row"><dt>${label}</dt><dd>${val}</dd></div>`
    )
    .join('');

  showcaseMainImg.style.opacity = '0.35';
  setTimeout(() => {
    showcaseMainImg.src = v.photos[0].src;
    showcaseMainImg.alt = v.name;
    showcaseMainImg.style.opacity = '1';
  }, 120);

  if (v.photos.length > 1) {
    showcaseThumbs.innerHTML = v.photos
      .map(
        (p, idx) =>
          `<button type="button" class="thumb-btn ${idx === 0 ? 'is-active' : ''}" data-src="${p.src}">
            <img src="${p.src}" alt="${p.label}" />
            <span>${p.label}</span>
          </button>`
      )
      .join('');
    showcaseThumbs.querySelectorAll('.thumb-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        showcaseMainImg.src = btn.dataset.src;
        showcaseThumbs.querySelectorAll('.thumb-btn').forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
      });
    });
  } else {
    showcaseThumbs.innerHTML = `<span class="thumb-single-note">Реальное фото автомобиля · ${v.name}</span>`;
  }
}

fleetTabs.forEach((tab) => {
  tab.addEventListener('click', () => renderVehicle(tab.dataset.vehicle));
});

document.getElementById('prevVehicleBtn')?.addEventListener('click', () => {
  const next = (currentVehicleIndex - 1 + VEHICLE_KEYS.length) % VEHICLE_KEYS.length;
  renderVehicle(VEHICLE_KEYS[next]);
});

document.getElementById('nextVehicleBtn')?.addEventListener('click', () => {
  const next = (currentVehicleIndex + 1) % VEHICLE_KEYS.length;
  renderVehicle(VEHICLE_KEYS[next]);
});

renderVehicle('crafter');

// 02 / Interactive Editorial Photo Lookbook (7 unique real photographs)
const ROUTES_DATA = {
  belaya: {
    badge: 'БАШКОРТОСТАН · ~220 КМ ОТ УФЫ',
    headline: 'Река Белая',
    photo: './images/routes/belaya.jpg?v=2',
    routeText: 'Уфа — Река Белая (сплав)',
    time: '3.5 часа в пути',
    bus: 'VW Crafter с прицепом',
    busValue: 'Volkswagen Crafter (до 20 мест, с прицепом)',
    desc: 'Заброска группы с катамаранами, рафтами и палатками к старту сплава по Белой и встреча машины на точке финиша.',
    ctaText: 'Выбрать этот маршрут →',
    isCustom: false,
  },
  aigir: {
    badge: 'ЮЖНЫЙ УРАЛ · ~190 КМ ОТ УФЫ',
    headline: 'Хребет Айгир',
    photo: './images/routes/aigir.jpg?v=2',
    routeText: 'Уфа — Айгир',
    time: '3 часа в пути',
    bus: 'Mercedes-Benz Sprinter',
    busValue: 'Mercedes-Benz Sprinter (до 20 мест)',
    desc: 'Выезды на выходные к хребту Караташ и скалам Зубы Шурале. Подача и возвращение точно к согласованному времени.',
    ctaText: 'Выбрать этот маршрут →',
    isCustom: false,
  },
  inzer: {
    badge: 'БАШКОРТОСТАН · ~170 КМ ОТ УФЫ',
    headline: 'Река Инзер',
    photo: './images/routes/inzer.jpg?v=2',
    routeText: 'Уфа — Инзер (сплав)',
    time: '2.5 часа в пути',
    bus: 'VW Crafter с прицепом',
    busValue: 'Volkswagen Crafter (до 20 мест, с прицепом)',
    desc: 'Быстрая заброска к Малому и Большому Инзеру. Прицеп спокойно вмещает туристические рюкзаки и лодки.',
    ctaText: 'Выбрать этот маршрут →',
    isCustom: false,
  },
  nugush: {
    badge: 'НАЦПАРК «БАШКИРИЯ» · ~260 КМ ОТ УФЫ',
    headline: 'Нугуш',
    photo: './images/routes/nugush.jpg?v=2',
    routeText: 'Уфа — Нугушское водохранилище',
    time: '3.5 часа в пути',
    bus: 'Mercedes-Benz Sprinter',
    busValue: 'Mercedes-Benz Sprinter (до 20 мест)',
    desc: 'Комфортная доставка компаний на базы отдыха, кемпинги у воды и семейные выезды в Национальный парк «Башкирия».',
    ctaText: 'Выбрать этот маршрут →',
    isCustom: false,
  },
  pavlovka: {
    badge: 'УФИМСКИЙ РАЙОН · ~120 КМ ОТ УФЫ',
    headline: 'Павловское водохранилище',
    photo: './images/routes/pavlovka.jpg?v=2',
    routeText: 'Уфа — Павловское водохранилище',
    time: '1.5 часа в пути',
    bus: 'Peugeot Boxer',
    busValue: 'Peugeot Boxer (до 20 мест)',
    desc: 'Короткий и удобный выезд на турбазы Павловки для корпоративов, праздников и отдыха на воде.',
    ctaText: 'Выбрать этот маршрут →',
    isCustom: false,
  },
  yuryuzan: {
    badge: 'ЮЖНЫЙ УРАЛ · ~210 КМ ОТ УФЫ',
    headline: 'Юрюзань и Ай',
    photo: './images/routes/yuryuzan.jpg?v=2',
    routeText: 'Уфа — Река Юрюзань / Ай (сплав)',
    time: '3 часа в пути',
    bus: 'VW Crafter с прицепом',
    busValue: 'Volkswagen Crafter (до 20 мест, с прицепом)',
    desc: 'Сплавы по рекам Юрюзань и Ай: забираем группу по точкам в Уфе, везём снаряжение в прицепе и встречаем на финише.',
    ctaText: 'Выбрать этот маршрут →',
    isCustom: false,
  },
  custom: {
    badge: 'ВСЯ РОССИЯ · ИНДИВИДУАЛЬНЫЙ МАРШРУТ',
    headline: 'Любая точка из Уфы',
    photo: './images/routes/russia.jpg?v=2',
    routeText: '',
    time: 'По вашему графику',
    bus: 'Подберём под группу',
    busValue: 'Любой подходящий',
    desc: 'Ездим не только по рекам — отвезём в любой город России, деревню, санаторий, на базу отдыха, в аэропорт или на корпоратив.',
    ctaText: 'Указать свой маршрут →',
    isCustom: true,
  },
};

// Preload all 7 real route photos for instant hover switching
Object.values(ROUTES_DATA).forEach((item) => {
  const pre = new Image();
  pre.src = item.photo;
});

let activeRouteId = 'belaya';
const routeRows = document.querySelectorAll('.route-row');
const lookbookImg = document.getElementById('lookbookImg');
const lookbookBadge = document.getElementById('lookbookBadge');
const lookbookHeadline = document.getElementById('lookbookHeadline');
const inspectorTime = document.getElementById('inspectorTime');
const inspectorBus = document.getElementById('inspectorBus');
const inspectorDesc = document.getElementById('inspectorDesc');
const useRouteBtn = document.getElementById('useRouteBtn');

function activateRoute(id) {
  const data = ROUTES_DATA[id];
  if (!data || id === activeRouteId) return;
  activeRouteId = id;

  routeRows.forEach((r) => r.classList.toggle('is-active', r.dataset.routeId === id));
  lookbookBadge.textContent = data.badge;
  lookbookHeadline.textContent = data.headline;
  inspectorTime.textContent = data.time;
  inspectorBus.textContent = data.bus;
  inspectorDesc.textContent = data.desc;
  useRouteBtn.textContent = data.ctaText;

  if (!lookbookImg.src.endsWith(data.photo)) {
    lookbookImg.style.opacity = '0.35';
    setTimeout(() => {
      lookbookImg.src = data.photo;
      lookbookImg.alt = data.headline;
      lookbookImg.style.opacity = '1';
    }, 140);
  }
}

routeRows.forEach((row) => {
  row.addEventListener('mouseenter', () => activateRoute(row.dataset.routeId));
  row.addEventListener('click', () => activateRoute(row.dataset.routeId));
});

// 03 / Booking & Live Summary Sync
const bookingSection = document.getElementById('booking');
const bookingForm = document.getElementById('bookingForm');
const busSelect = document.getElementById('busName');
const routeInput = document.getElementById('route');
const dateInput = document.getElementById('date');
const passengersInput = document.getElementById('passengers');
const commentInput = document.getElementById('comment');

const ticketRoutePreview = document.getElementById('ticketRoutePreview');
const ticketBusPreview = document.getElementById('ticketBusPreview');
const ticketMetaPreview = document.getElementById('ticketMetaPreview');
const ticketCommentWrap = document.getElementById('ticketCommentWrap');
const ticketCommentPreview = document.getElementById('ticketCommentPreview');

function syncBookingSummary() {
  ticketRoutePreview.textContent = routeInput.value.trim() || 'Любой ваш маршрут из Уфы';
  ticketBusPreview.textContent = busSelect.value || 'Любой подходящий';

  const parts = [];
  if (dateInput.value) {
    parts.push(new Date(dateInput.value + 'T00:00:00').toLocaleDateString('ru-RU'));
  }
  if (passengersInput.value.trim()) {
    parts.push(`${passengersInput.value.trim()} чел.`);
  }
  ticketMetaPreview.textContent = parts.length ? parts.join(' · ') : 'По согласованию';

  const commentText = commentInput.value.trim();
  if (commentText) {
    ticketCommentWrap.style.display = 'flex';
    ticketCommentPreview.textContent = commentText;
  } else {
    ticketCommentWrap.style.display = 'none';
    ticketCommentPreview.textContent = '';
  }
}

[routeInput, busSelect, dateInput, passengersInput, commentInput].forEach((el) => {
  el?.addEventListener('input', syncBookingSummary);
  el?.addEventListener('change', syncBookingSummary);
});
syncBookingSummary();

selectShowcaseBusBtn?.addEventListener('click', () => {
  const val = selectShowcaseBusBtn.dataset.busValue;
  if (val && busSelect) {
    busSelect.value = val;
    syncBookingSummary();
  }
  bookingSection.scrollIntoView({ behavior: 'smooth' });
  setTimeout(() => routeInput?.focus(), 450);
});

useRouteBtn?.addEventListener('click', () => {
  const data = ROUTES_DATA[activeRouteId];
  if (data) {
    routeInput.value = data.routeText;
    busSelect.value = data.busValue;
    syncBookingSummary();
  }
  bookingSection.scrollIntoView({ behavior: 'smooth' });
  setTimeout(() => {
    if (data?.isCustom) {
      routeInput?.focus();
    } else {
      document.getElementById('fullName')?.focus();
    }
  }, 450);
});

// 04 / FAQ Accordion
document.querySelectorAll('.faq-item').forEach((item) => {
  const trigger = item.querySelector('.faq-trigger');
  trigger?.addEventListener('click', () => {
    const isOpen = item.classList.contains('is-open');
    document.querySelectorAll('.faq-item').forEach((other) => {
      other.classList.remove('is-open');
      other.querySelector('.faq-trigger')?.setAttribute('aria-expanded', 'false');
    });
    if (!isOpen) {
      item.classList.add('is-open');
      trigger.setAttribute('aria-expanded', 'true');
    }
  });
});

// Phone input mask: +7 (XXX) XXX-XX-XX
const phoneInput = document.getElementById('phone');
function formatRuPhone(raw) {
  let digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits[0] === '8' || digits[0] === '7') {
    digits = '7' + digits.slice(1);
  } else {
    digits = '7' + digits;
  }
  digits = digits.slice(0, 11);
  let out = '+7';
  if (digits.length > 1) out += ' (' + digits.slice(1, 4);
  if (digits.length >= 4) out += ') ' + digits.slice(4, 7);
  if (digits.length >= 7) out += '-' + digits.slice(7, 9);
  if (digits.length >= 9) out += '-' + digits.slice(9, 11);
  return out;
}

phoneInput?.addEventListener('input', () => {
  phoneInput.value = formatRuPhone(phoneInput.value);
});

// Form submission -> POST /api/booking (with static preview fallback)
const submitBtn = document.getElementById('submitBtn');
const formStatus = document.getElementById('formStatus');

bookingForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  formStatus.textContent = '';
  formStatus.className = 'form-status';

  const payload = {
    fullName: bookingForm.fullName.value.trim(),
    phone: bookingForm.phone.value.trim(),
    route: bookingForm.route.value.trim(),
    busName: bookingForm.busName.value,
    date: bookingForm.date.value,
    passengers: bookingForm.passengers.value.trim(),
    comment: bookingForm.comment.value.trim(),
    website: bookingForm.website?.value.trim() || '',
  };

  if (payload.fullName.length < 2) {
    formStatus.textContent = 'Укажите имя и фамилию.';
    formStatus.classList.add('is-error');
    return;
  }
  if (payload.phone.replace(/\D/g, '').length < 11) {
    formStatus.textContent = 'Укажите корректный номер телефона.';
    formStatus.classList.add('is-error');
    return;
  }
  if (payload.route.length < 2) {
    formStatus.textContent = 'Укажите примерный маршрут.';
    formStatus.classList.add('is-error');
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = 'Отправка...';

  try {
    const res = await fetch('/api/booking', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (res.status === 404 || res.status === 405) {
      const msg = encodeURIComponent(
        `Здравствуйте! Заявка ТРОПА 102:\nИмя: ${payload.fullName}\nТелефон: ${payload.phone}\nМаршрут: ${payload.route}\nАвтобус: ${payload.busName}${payload.comment ? `\nПожелания: ${payload.comment}` : ''}`
      );
      formStatus.innerHTML = `Статическая версия: отправьте заявку напрямую в <a href="https://wa.me/79170000000?text=${msg}" target="_blank" rel="noopener" style="text-decoration:underline">WhatsApp</a> или <a href="https://t.me/tropa102_ufa" target="_blank" rel="noopener" style="text-decoration:underline">Telegram</a>.`;
      formStatus.classList.add('is-success');
      return;
    }

    const data = await res.json();
    if (!res.ok || !data.ok) {
      formStatus.textContent = data.error || 'Не удалось отправить заявку.';
      formStatus.classList.add('is-error');
      return;
    }

    formStatus.textContent = data.message || 'Заявка отправлена!';
    formStatus.classList.add('is-success');
    bookingForm.reset();
    syncBookingSummary();
  } catch {
    formStatus.textContent = 'Ошибка сети. Попробуйте ещё раз или позвоните нам.';
    formStatus.classList.add('is-error');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Забронировать автобус →';
  }
});
