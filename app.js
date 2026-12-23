/* ============================================================
   Заявка на материалы — логика
   Категория определяется по словарю материалов (мгновенно, офлайн).
   Отправка: Viber (номер поставщика) или почта (mailto).
   Данные (черновик и контакты поставщика) — только в этом браузере.
   ============================================================ */

'use strict';

/* ---------- 1. Словарь категорий ---------- */
const CATEGORIES = [
  {
    id: 'electric',
    title: 'Электрика',
    stems: ['кабел', 'провод', 'провол', 'розет', 'выключат', 'автомат', 'дифавтомат', 'узо',
      'щит', 'щито', 'ламп', 'светильник', 'люстр', 'гофр', 'клемм', 'наконечник', 'удлинит',
      'вилк', 'подрозетн', 'трансформатор', 'контактор', 'шнур', 'светодиод', 'прожектор',
      'бра', 'подсветк', 'зажим', 'маркировк', 'кабель-канал', 'лоток']
  },
  {
    id: 'plumbing',
    title: 'Сантехника',
    stems: ['труб', 'фитинг', 'кран', 'смесит', 'унитаз', 'сифон', 'муфт', 'тройник', 'уголок',
      'полипропилен', 'ппр', 'пнд', 'радиатор', 'полотенцесушит', 'шланг', 'насос', 'заглушк',
      'ревизи', 'трап', 'подводк', 'эксцентрик', 'бочонок', 'коллектор', 'американк', 'биде',
      'раковин', 'мойк', 'ванн', 'инсталляц', 'счетчик воды']
  },
  {
    id: 'building',
    title: 'Стройматериалы',
    stems: ['цемент', 'песок', 'песчан', 'щебен', 'отсев', 'кирпич', 'блок', 'газобетон',
      'гипсокартон', 'гкл', 'гвл', 'профиль', 'штукатур', 'шпакле', 'клей', 'стяжк', 'бетон',
      'арматур', 'сетк', 'рубероид', 'утеплит', 'пенопласт', 'минват', 'пена', 'герметик',
      'осб', 'фанер', 'доск', 'брус', 'вагонк', 'пластификатор', 'керамзит', 'мастик', 'битум',
      'гипс', 'известь', 'побелк', 'перегородк', 'угол', 'маяк']
  },
  {
    id: 'finish',
    title: 'Отделка и ЛКМ',
    stems: ['краск', 'эмаль', 'грунт', 'лак', 'обои', 'валик', 'кист', 'шпател', 'плитк',
      'керамогранит', 'ламинат', 'линолеум', 'плинтус', 'наличник', 'монтажн', 'декоративн',
      'панел', 'колер', 'растворител', 'уайт', 'кнауф', 'шовн', 'затирк', 'жидкие гвозди']
  },
  {
    id: 'fastener',
    title: 'Крепёж',
    stems: ['саморез', 'шуруп', 'дюбел', 'анкер', 'болт', 'гайк', 'шайб', 'гвозд', 'хомут',
      'скоб', 'шпильк', 'заклепк', 'винт', 'конфирмат', 'гровер', 'стяжк мебельн']
  },
  {
    id: 'tool',
    title: 'Инструмент',
    stems: ['дрель', 'шуруповерт', 'перфоратор', 'болгарк', 'диск', 'сверл', 'бур', 'пил',
      'уровен', 'рулетк', 'ключ', 'отвертк', 'молоток', 'струбцин', 'нож', 'лезви', 'напильник',
      'шлифмашин', 'лобзик', 'степлер', 'краскопульт', 'стаместк', 'зубил', 'тиск', 'вороток',
      'бита', 'наждач', 'щетк', 'лопат', 'грабл', 'ведро', 'стремянк', 'лестниц', 'тачк']
  },
  {
    id: 'ppe',
    title: 'Спецодежда и СИЗ',
    stems: ['перчатк', 'каск', 'респиратор', 'жилет', 'очк', 'наушник', 'спецобув', 'комбинезон',
      'маск', 'беруш', 'халат', 'бахил', 'щиток', 'краг', 'подшлемник', 'страховочн']
  },
  { id: 'other', title: 'Прочее', stems: [] }
];

const UNITS = ['шт', 'м', 'м²', 'м³', 'кг', 'л', 'упак', 'рул', 'компл'];

const LS_DRAFT = 'zayavka.draft.v1';
const LS_SUPPLIER = 'zayavka.supplier.v1';

/* Контакты поставщика по умолчанию.
   Впишите свои — они подставятся у всех посетителей сайта, пока человек не изменит их
   в окне «Поставщик». Пример:
   const DEFAULT_SUPPLIER = { name: 'СтройБаза, ООО', viber: '+375 29 123-45-67', email: 'zakaz@stroybaza.by' }; */
const DEFAULT_SUPPLIER = { name: '', viber: '', email: '' };

/* ---------- 2. Утилиты ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function plural(n, forms) {
  const a = Math.abs(n) % 100, b = a % 10;
  if (a > 10 && a < 20) return forms[2];
  if (b > 1 && b < 5) return forms[1];
  if (b === 1) return forms[0];
  return forms[2];
}

function fmtDate(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return d && m && y ? `${d}.${m}.${y}` : iso;
}

function todayStr() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()}`;
}

function digits(phone) {
  return String(phone).replace(/\D/g, '');
}

function normalize(s) {
  return String(s).toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9]+/g, ' ').trim();
}

/* ---------- 3. Определение категории ---------- */
function detectCategory(name) {
  const words = normalize(name).split(' ').filter((w) => w.length > 1);
  if (!words.length) return 'other';

  let best = 'other';
  let bestScore = 0;

  for (const cat of CATEGORIES) {
    if (!cat.stems.length) continue;
    let score = 0;
    const used = new Set();
    for (const w of words) {
      for (const stem of cat.stems) {
        if (used.has(w)) break;
        if (w.startsWith(stem)) {
          score += stem.length;   // более точное (длинное) слово весит больше
          used.add(w);
          break;
        }
      }
    }
    if (score > bestScore) { bestScore = score; best = cat.id; }
  }
  return bestScore > 0 ? best : 'other';
}

const catTitle = (id) => (CATEGORIES.find((c) => c.id === id) || CATEGORIES[CATEGORIES.length - 1]).title;

/* ---------- 4. Состояние ---------- */
const uid = () => 'r' + Math.random().toString(36).slice(2, 9);

function emptyRow() {
  return { id: uid(), name: '', qty: '1', unit: 'шт', cat: 'other', manual: false };
}

let state = {
  demo: false,
  rows: [],
  address: '',
  date: '',
  contact: '',
  note: '',
  supplier: { ...DEFAULT_SUPPLIER }
};

/* ---------- 5. Разметка позиции ---------- */
function rowHTML(row) {
  const opts = UNITS.map((u) => `<option value="${esc(u)}"${u === row.unit ? ' selected' : ''}>${esc(u)}</option>`).join('');
  const cats = CATEGORIES.map((c) => `<option value="${c.id}"${c.id === row.cat ? ' selected' : ''}>${esc(c.title)}</option>`).join('');
  return `
    <div class="row" data-id="${row.id}">
      <input class="input name" type="text" list="materialHints" value="${esc(row.name)}"
             placeholder="Наименование: кабель ВВГ 3×2,5" aria-label="Наименование материала" autocomplete="off">
      <select class="input cat${row.manual ? ' manual' : ''}" aria-label="Категория позиции" title="Категория — можно изменить">${cats}</select>
      <input class="input qty" type="number" inputmode="decimal" min="0" step="any" value="${esc(row.qty)}" aria-label="Количество">
      <select class="input unit" aria-label="Единица измерения">${opts}</select>
      <button class="del" type="button" aria-label="Удалить позицию" title="Удалить позицию">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>
      </button>
    </div>`;
}

function renderRows() {
  $('#rows').innerHTML = state.rows.map(rowHTML).join('');
  updatePosCount();
}

function updatePosCount() {
  const n = state.rows.filter((r) => r.name.trim()).length;
  $('#posCount').textContent = `${n} ${plural(n, ['позиция', 'позиции', 'позиций'])}`;
}

/* ---------- 6. Сводка ---------- */
function filledRows() {
  return state.rows.filter((r) => r.name.trim());
}

function grouped() {
  const rows = filledRows();
  const map = new Map();
  for (const r of rows) {
    if (!map.has(r.cat)) map.set(r.cat, []);
    map.get(r.cat).push(r);
  }
  const order = CATEGORIES.map((c) => c.id);
  return [...map.entries()]
    .sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0]))
    .map(([id, items]) => ({ id, title: catTitle(id), items }));
}

function renderSummary() {
  const groups = grouped();
  const total = filledRows().length;
  const cats = groups.length;

  $('#sumCount').textContent = total
    ? `${total} ${plural(total, ['позиция', 'позиции', 'позиций'])} · ${cats} ${plural(cats, ['категория', 'категории', 'категорий'])}`
    : 'пусто';

  if (!total) {
    $('#groups').innerHTML = '<p class="empty">Добавьте хотя бы одну позицию — здесь появятся категории и текст заявки.</p>';
  } else {
    let i = 0;
    $('#groups').innerHTML = groups.map((g) => {
      const items = g.items.map((it) => {
        i += 1;
        const qty = it.qty && Number(it.qty) > 0 ? `${esc(it.qty)} ${esc(it.unit)}` : esc(it.unit);
        return `<li><span class="num">${i}</span><span class="nm">${esc(it.name)}</span><span class="qn">${qty}</span></li>`;
      }).join('');
      return `<div class="group">
        <div class="group-head"><h3>${esc(g.title)}</h3><span class="n">${g.items.length}</span></div>
        <ul>${items}</ul>
      </div>`;
    }).join('');
  }

  const meta = [];
  if (state.address.trim()) meta.push(['Адрес', state.address.trim()]);
  if (state.date) meta.push(['Нужно к', fmtDate(state.date)]);
  if (state.contact.trim()) meta.push(['Контакт', state.contact.trim()]);
  if (state.note.trim()) meta.push(['Комментарий', state.note.trim()]);

  const metaEl = $('#meta');
  if (meta.length) {
    metaEl.hidden = false;
    metaEl.innerHTML = meta.map(([k, v]) => `<div><span class="k">${esc(k)}</span><span class="v">${esc(v)}</span></div>`).join('');
  } else {
    metaEl.hidden = true;
    metaEl.innerHTML = '';
  }

  renderSendNote();
}

function renderSendNote() {
  const note = $('#sendNote');
  if (note.dataset.custom === '1') return;
  const s = state.supplier;
  if (!s.viber && !s.email) {
    note.innerHTML = 'Поставщик не указан — откройте «Поставщик» в шапке, чтобы отправлять заявку.';
    return;
  }
  const parts = [];
  if (s.viber) parts.push(`Viber <strong>${esc(s.viber)}</strong>`);
  if (s.email) parts.push(`почта <strong>${esc(s.email)}</strong>`);
  note.innerHTML = 'Отправка: ' + parts.join(' · ');
}

/* ---------- 7. Текст заявки ---------- */
function buildMessage() {
  const groups = grouped();
  const lines = [`ЗАЯВКА НА МАТЕРИАЛЫ · ${todayStr()}`, ''];
  let i = 0;

  groups.forEach((g) => {
    lines.push(g.title.toUpperCase());
    g.items.forEach((it) => {
      i += 1;
      const qty = it.qty && Number(it.qty) > 0 ? ` — ${it.qty} ${it.unit}` : '';
      lines.push(`${i}. ${it.name.trim()}${qty}`);
    });
    lines.push('');
  });

  const tail = [];
  if (state.address.trim()) tail.push(`Доставка: ${state.address.trim()}`);
  if (state.date) tail.push(`Нужно к: ${fmtDate(state.date)}`);
  if (state.contact.trim()) tail.push(`Контакт: ${state.contact.trim()}`);
  if (state.note.trim()) tail.push(`Комментарий: ${state.note.trim()}`);
  if (tail.length) lines.push(...tail);

  return lines.join('\n').trim();
}

/* ---------- 8. Черновик и настройки ---------- */
let saveTimer = null;
function saveDraft() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      localStorage.setItem(LS_DRAFT, JSON.stringify({
        demo: state.demo, rows: state.rows, address: state.address,
        date: state.date, contact: state.contact, note: state.note
      }));
    } catch (e) { /* приватный режим — просто не сохраняем */ }
  }, 250);
}

function saveSupplier() {
  try { localStorage.setItem(LS_SUPPLIER, JSON.stringify(state.supplier)); } catch (e) {}
}

function loadAll() {
  try {
    const s = JSON.parse(localStorage.getItem(LS_SUPPLIER) || 'null');
    if (s && typeof s === 'object') {
      state.supplier = {
        name: s.name || DEFAULT_SUPPLIER.name,
        viber: s.viber || DEFAULT_SUPPLIER.viber,
        email: s.email || DEFAULT_SUPPLIER.email
      };
    }
  } catch (e) {}

  let draft = null;
  try { draft = JSON.parse(localStorage.getItem(LS_DRAFT) || 'null'); } catch (e) {}

  if (draft && Array.isArray(draft.rows) && draft.rows.length) {
    state.rows = draft.rows.map((r) => ({
      id: r.id || uid(), name: r.name || '', qty: r.qty ?? '1', unit: r.unit || 'шт',
      cat: CATEGORIES.some((c) => c.id === r.cat) ? r.cat : 'other', manual: !!r.manual
    }));
    state.demo = !!draft.demo;
    state.address = draft.address || '';
    state.date = draft.date || '';
    state.contact = draft.contact || '';
    state.note = draft.note || '';
  } else {
    state.rows = [
      { id: uid(), name: 'Кабель ВВГнг 3×2,5', qty: '50', unit: 'м', cat: 'electric', manual: false },
      { id: uid(), name: 'Дюбель 6×40', qty: '200', unit: 'шт', cat: 'fastener', manual: false },
      { id: uid(), name: 'Гипсокартон 2500×1200×12,5', qty: '12', unit: 'шт', cat: 'building', manual: false }
    ];
    state.demo = true;
  }
}

function fillFields() {
  $('#fAddress').value = state.address;
  $('#fDate').value = state.date;
  $('#fContact').value = state.contact;
  $('#fNote').value = state.note;
  $('#demoNote').hidden = !state.demo;
  const s = state.supplier;
  $('#supplierLine').textContent = s.name ? s.name : 'Поставщик не указан';
}

/* ---------- 9. Тосты ---------- */
let toastTimer = null;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('on'), 4200);
}

/* ---------- 10. Копирование ---------- */
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (e) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch (e2) { return false; }
  }
}

/* ---------- 11. Отправка ---------- */
function requirePositions() {
  const rows = filledRows();
  if (!rows.length) {
    toast('Сначала добавьте хотя бы одну позицию');
    const first = $('#rows .name');
    if (first) first.focus();
    return false;
  }
  return true;
}

function openSettings() {
  $('#sName').value = state.supplier.name;
  $('#sViber').value = state.supplier.viber;
  $('#sEmail').value = state.supplier.email;
  $('#errViber').hidden = true;
  $('#errEmail').hidden = true;
  const d = $('#settingsDialog');
  if (typeof d.showModal === 'function') d.showModal();
  else { $('#sViber').focus(); }
}

async function sendViber() {
  if (!requirePositions()) return;
  if (!state.supplier.viber) {
    openSettings();
    toast('Укажите номер Viber поставщика');
    return;
  }
  const body = buildMessage();
  const ok = await copyText(body);
  const note = $('#sendNote');
  note.dataset.custom = '1';
  note.innerHTML = ok
    ? `Текст заявки скопирован. В Viber откройте чат <strong>${esc(state.supplier.viber)}</strong> и вставьте его: Ctrl+V на компьютере, долгое нажатие → «Вставить» на телефоне.`
    : `Откройте чат <strong>${esc(state.supplier.viber)}</strong> в Viber — текст заявки перед отправкой можно скопировать кнопкой ниже.`;

  window.location.href = 'viber://chat?number=%2B' + digits(state.supplier.viber);
  toast('Открываю Viber, текст заявки в буфере');
}

function sendEmail() {
  if (!requirePositions()) return;
  if (!state.supplier.email) {
    openSettings();
    toast('Укажите почту поставщика');
    return;
  }
  const count = filledRows().length;
  const subject = `Заявка на материалы · ${todayStr()} · ${count} ${plural(count, ['позиция', 'позиции', 'позиций'])}`;
  const body = buildMessage();
  window.location.href = `mailto:${encodeURIComponent(state.supplier.email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  toast('Открываю почтовую программу с готовым письмом');
}

/* ---------- 12. События ---------- */
function bind() {
  // позиции
  const rowsEl = $('#rows');

  rowsEl.addEventListener('input', (e) => {
    const rowEl = e.target.closest('.row');
    if (!rowEl) return;
    const row = state.rows.find((r) => r.id === rowEl.dataset.id);
    if (!row) return;

    if (e.target.classList.contains('name')) {
      row.name = e.target.value;
      if (state.demo) { state.demo = false; $('#demoNote').hidden = true; }

      if (!row.manual) {
        const detected = detectCategory(row.name);
        if (detected !== row.cat) {
          row.cat = detected;
          const sel = rowEl.querySelector('.cat');
          sel.value = detected;
          if (row.name.trim().length > 2) {
            sel.classList.remove('flash');
            void sel.offsetWidth;
            sel.classList.add('flash');
          }
        }
      }
    } else if (e.target.classList.contains('qty')) {
      row.qty = e.target.value;
    }
    updatePosCount();
    renderSummary();
    saveDraft();
  });

  rowsEl.addEventListener('change', (e) => {
    const rowEl = e.target.closest('.row');
    if (!rowEl) return;
    const row = state.rows.find((r) => r.id === rowEl.dataset.id);
    if (!row) return;

    if (e.target.classList.contains('cat')) {
      row.cat = e.target.value;
      row.manual = true;
      e.target.classList.add('manual');
      renderSummary();
      saveDraft();
    } else if (e.target.classList.contains('unit')) {
      row.unit = e.target.value;
      renderSummary();
      saveDraft();
    }
  });

  rowsEl.addEventListener('click', (e) => {
    const btn = e.target.closest('.del');
    if (!btn) return;
    const rowEl = btn.closest('.row');
    state.rows = state.rows.filter((r) => r.id !== rowEl.dataset.id);
    if (!state.rows.length) state.rows = [emptyRow()];
    state.demo = false;
    $('#demoNote').hidden = true;
    renderRows();
    renderSummary();
    saveDraft();
  });

  $('#addRow').addEventListener('click', () => {
    state.rows.push(emptyRow());
    renderRows();
    const inputs = rowsEl.querySelectorAll('.row .name');
    if (inputs.length) inputs[inputs.length - 1].focus();
    renderSummary();
    saveDraft();
  });

  $('#clearDemo').addEventListener('click', () => {
    state.rows = [emptyRow()];
    state.demo = false;
    $('#demoNote').hidden = true;
    renderRows();
    renderSummary();
    saveDraft();
    $('#rows .name').focus();
  });

  // параметры заявки
  const fieldMap = { fAddress: 'address', fDate: 'date', fContact: 'contact', fNote: 'note' };
  Object.entries(fieldMap).forEach(([id, key]) => {
    $('#' + id).addEventListener('input', (e) => {
      state[key] = e.target.value;
      renderSummary();
      saveDraft();
    });
  });

  // отправка
  $('#sendViber').addEventListener('click', sendViber);
  $('#sendEmail').addEventListener('click', sendEmail);
  $('#copyText').addEventListener('click', async () => {
    const btn = $('#copyText');
    if (!requirePositions()) return;
    const ok = await copyText(buildMessage());
    toast(ok ? 'Текст заявки скопирован' : 'Не удалось скопировать — выделите текст вручную');
    if (ok) {
      const prev = btn.textContent;
      btn.textContent = 'Скопировано';
      setTimeout(() => { btn.textContent = prev; }, 1800);
    }
  });

  // настройки поставщика
  $('#openSettings').addEventListener('click', openSettings);
  $('#cancelSettings').addEventListener('click', () => $('#settingsDialog').close());

  $('#settingsForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = $('#sName').value.trim();
    const viber = $('#sViber').value.trim();
    const email = $('#sEmail').value.trim();

    const viberOk = !viber || digits(viber).length >= 9;
    const emailOk = !email || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);

    $('#errViber').hidden = viberOk;
    $('#errEmail').hidden = emailOk;
    if (!viberOk || !emailOk) return;

    state.supplier = { name, viber, email };
    saveSupplier();
    $('#supplierLine').textContent = name || 'Поставщик не указан';
    $('#sendNote').dataset.custom = '';
    renderSendNote();
    $('#settingsDialog').close();
    toast('Контакты поставщика сохранены');
  });
}

/* ---------- 13. Старт ---------- */
loadAll();
fillFields();
renderRows();
renderSummary();
bind();
