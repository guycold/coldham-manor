// Coldham Manor BnB: public page. Plain JS, no build step.
// Everything is built with DOM nodes (textContent), never innerHTML, so content
// typed into /admin can't inject markup.

'use strict';

const state = { data: null, cal: { offset: 0, from: null, to: null, msg: '' } };

// ---------- Tiny helpers ----------

function h(tag, props, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat(Infinity)) {
    if (c == null || c === false || c === '') continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

function safeUrl(u) {
  if (typeof u !== 'string' || !u.trim()) return null;
  const s = u.trim();
  if (s.startsWith('/') && !s.startsWith('//')) return s;
  try {
    const p = new URL(s);
    return ['https:', 'http:', 'tel:'].includes(p.protocol) ? p.href : null;
  } catch {
    return null;
  }
}

function link(text, url, cls) {
  const href = safeUrl(url);
  if (!href) return h('span', { class: cls }, text);
  const external = /^https?:/.test(href);
  return h('a', { class: cls, href, target: external ? '_blank' : null, rel: external ? 'noopener noreferrer' : null }, text);
}

const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseYmd = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};
const addDays = (s, n) => {
  const d = parseYmd(s);
  d.setDate(d.getDate() + n);
  return ymd(d);
};
const todayYmd = () => ymd(new Date());
const fmtDate = (s, opts = { weekday: 'short', day: 'numeric', month: 'short' }) => parseYmd(s).toLocaleDateString('en-GB', opts);
const nightsBetween = (a, b) => Math.round((parseYmd(b) - parseYmd(a)) / 86400000);

function scoreWord(s) {
  if (s >= 9.5) return 'Exceptional';
  if (s >= 9) return 'Superb';
  if (s >= 8.6) return 'Fabulous';
  if (s >= 8) return 'Very good';
  if (s >= 7) return 'Good';
  return 'Review score';
}

function overallScore() {
  const items = state.data.reviews?.items || [];
  const scores = items.map((r) => Number(r.score)).filter((n) => !Number.isNaN(n));
  if (!scores.length) return null;
  return Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10;
}

function scoreBadge(score, big) {
  return h('span', { class: `score${big ? ' score--big' : ''}` }, Number(score).toFixed(1).replace(/\.0$/, ''));
}

function section(id, title, ...children) {
  return h('section', { id, class: 'section' }, title ? h('h2', { class: 'section__title' }, title) : null, ...children);
}

// ---------- WhatsApp ----------

function primaryWhatsApp() {
  const hosts = state.data.public.contact?.hosts || [];
  return hosts.find((x) => (x.whatsapp || '').replace(/\D/g, '').length >= 8);
}

function whatsappUrl(number, text) {
  return `https://wa.me/${String(number).replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;
}

function requestMessage() {
  const c = state.data.public.contact || {};
  const { from, to } = state.cal;
  if (from && to) {
    const n = nightsBetween(from, to);
    return (c.requestTemplate || '')
      .replace('{from}', fmtDate(from, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }))
      .replace('{to}', fmtDate(to, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }))
      .replace('{nights}', `${n} night${n === 1 ? '' : 's'}`);
  }
  return c.generalTemplate || "Hi! I'd love to come and stay.";
}

function requestStay(e) {
  e?.preventDefault();
  const host = primaryWhatsApp();
  if (!host) {
    alert('The hosts have not added their WhatsApp number yet. (Hosts: add it in /admin → Contact.)');
    return;
  }
  window.open(whatsappUrl(host.whatsapp, requestMessage()), '_blank', 'noopener');
}

function requestButton(label = 'Request dates', cls = 'btn btn--primary') {
  return h('button', { class: cls, type: 'button', onclick: requestStay }, label);
}

const CTA_DEFAULTS = {
  ctaTitle: 'For enquiries and bookings, WhatsApp us today!',
  ctaText: 'We reply faster than the Oxford Tube. No booking fees, no small print, no judgement.',
};

// The big "contact us" banner under the title. Hidden until a WhatsApp number exists.
function renderCta() {
  if (!primaryWhatsApp()) return null;
  const c = state.data.public.contact || {};
  return h(
    'div',
    { class: 'card cta' },
    h('div', { class: 'cta__text' }, h('strong', null, c.ctaTitle || CTA_DEFAULTS.ctaTitle), h('p', null, c.ctaText || CTA_DEFAULTS.ctaText)),
    requestButton('💬 Message us on WhatsApp', 'btn btn--whatsapp cta__btn'),
  );
}

// Small round WhatsApp button that stays in the corner while scrolling.
function renderFab() {
  if (!primaryWhatsApp()) return null;
  return h('button', { type: 'button', class: 'fab', 'aria-label': 'Message us on WhatsApp', title: 'Message us on WhatsApp', onclick: requestStay }, '💬');
}

// ---------- Sections ----------

function renderOverview() {
  const { listing } = state.data.public;
  const score = overallScore();
  const reviews = state.data.reviews?.items || [];
  const photos = (listing.photos || []).filter((p) => safeUrl(p.src));
  // The layout adapts to 1–4 photos; only an empty listing gets a placeholder.
  const tiles = photos.length ? photos.slice(0, 4) : [null];

  const gallery = h(
    'div',
    { class: `gallery gallery--n${tiles.length}` },
    tiles.map((p, i) =>
      p
        ? h(
            'a',
            { class: `gallery__item gallery__item--${i}`, href: safeUrl(p.src), onclick: (e) => { e.preventDefault(); openPhotos(photos, i); } },
            h('img', { src: safeUrl(p.src), alt: p.alt || 'Photo of the room', loading: i ? 'lazy' : 'eager' }),
          )
        : h('div', { class: `gallery__item gallery__item--${i} gallery__placeholder` }, h('span', null, ['🌳', '🦈', '☕', '🏛️', '📷'][i]), h('small', null, 'Photo coming soon')),
    ),
    photos.length > 1 ? h('button', { type: 'button', class: 'btn gallery__all', onclick: () => openPhotos(photos, 0) }, `📷 Show all ${photos.length} photos`) : null,
  );

  const scoreCard = score
    ? h(
        'a',
        { class: 'card scorecard', href: '#reviews' },
        h('div', { class: 'scorecard__top' }, h('div', null, h('strong', null, scoreWord(score)), h('small', null, `${reviews.length} review${reviews.length === 1 ? '' : 's'}`)), scoreBadge(score)),
        reviews[0] ? h('blockquote', { class: 'scorecard__quote' }, `“${reviews[0].liked}”`, h('cite', null, `${reviews[0].avatar || ''} ${reviews[0].name}`)) : null,
      )
    : null;

  const fun = listing.funFact;
  const funCard = fun?.title
    ? h('div', { class: 'card funfact' }, h('h3', null, fun.title), h('p', null, fun.text), fun.url ? link(`${fun.linkText || 'Read more'} ↗`, fun.url, 'textlink') : null)
    : null;

  return section(
    'overview',
    null,
    h(
      'div',
      { class: 'titlebar' },
      h(
        'div',
        null,
        h('div', { class: 'titlebar__meta' }, h('span', { class: 'chip' }, listing.type), h('span', { class: 'stars', title: listing.starsNote || '' }, '★'.repeat(Number(listing.stars) || 0)), listing.starsNote ? h('small', { class: 'muted' }, `(${listing.starsNote})`) : null),
        h('h1', { class: 'titlebar__title' }, listing.title),
        h('p', { class: 'titlebar__loc' }, '📍 ', listing.areaLine, ' · ', link('Show on map', listing.mapUrl, 'textlink')),
      ),
      h('div', { class: 'titlebar__actions' }, h('a', { class: 'btn btn--primary', href: '#availability' }, 'Reserve')),
    ),
    renderCta(),
    renderGuestBox(),
    h('div', { class: 'overview' }, gallery, h('aside', { class: 'overview__side' }, scoreCard, funCard)),
    h(
      'div',
      { class: 'overview__body' },
      h(
        'div',
        null,
        listing.demandLine ? h('p', { class: 'demand' }, '🔥 ', listing.demandLine) : null,
        h('p', { class: 'lead' }, listing.intro),
        h('h3', { class: 'subhead' }, 'Most popular facilities'),
        h('ul', { class: 'highlights' }, (listing.highlights || []).map((x) => h('li', null, h('span', { 'aria-hidden': 'true' }, x.icon), x.text))),
      ),
      h(
        'div',
        { class: 'card host' },
        h('div', { class: 'host__avatar', 'aria-hidden': 'true' }, '🏡'),
        h('div', null, h('strong', null, `Hosted by ${listing.hostedBy}`), h('p', { class: 'muted' }, listing.hostBlurb)),
      ),
    ),
  );
}

function priceBlock() {
  const l = state.data.public.listing;
  return h(
    'div',
    { class: 'price' },
    h('s', { class: 'price__was' }, l.priceWas),
    h('span', { class: 'price__now' }, l.priceNow),
    h('small', { class: 'muted' }, l.priceUnit),
    l.priceNote ? h('span', { class: 'price__note' }, l.priceNote) : null,
  );
}

function renderRoom() {
  const { room, listing } = state.data.public;
  return section(
    'room',
    'The room',
    h(
      'div',
      { class: 'roomtable' },
      h('div', { class: 'roomtable__head' }, h('span', null, 'Room type'), h('span', null, 'Your choices'), h('span', null, 'Price'), h('span', null, '')),
      h(
        'div',
        { class: 'roomtable__row' },
        h('div', null, h('a', { class: 'roomtable__name', href: '#room-details' }, room.name), h('p', { class: 'muted' }, room.summary)),
        h('ul', { class: 'perks' }, (listing.perks || []).map((p) => h('li', null, '✓ ', p))),
        priceBlock(),
        h('div', null, h('a', { class: 'btn btn--primary', href: '#availability' }, 'Pick dates')),
      ),
    ),
    h('div', { id: 'room-details', class: 'features' }, (room.features || []).map((f) => h('div', { class: 'feature' }, h('span', { class: 'feature__icon', 'aria-hidden': 'true' }, f.icon), h('div', null, h('strong', null, f.title), h('p', null, f.text))))),
    room.extras?.length
      ? h('div', { class: 'card extras' }, h('h3', { class: 'subhead' }, 'Extras'), h('ul', null, room.extras.map((x) => h('li', null, h('span', null, `${x.icon} ${x.title}`), h('strong', { class: 'free' }, x.price)))))
      : null,
  );
}

// ---------- Calendar ----------

function dayStatus(s) {
  return state.data.calendar?.[s] || null;
}

function rangeFree(from, to) {
  for (let d = from; d < to; d = addDays(d, 1)) if (dayStatus(d)) return false;
  return true;
}

function onDayClick(s) {
  const c = state.cal;
  c.msg = '';
  if (c.from && !c.to && s > c.from) {
    if (rangeFree(c.from, s)) c.to = s;
    else c.msg = 'Some of those nights are already taken. Try a shorter stay or different dates.';
  } else if (dayStatus(s)) {
    c.msg = `${fmtDate(s)} is taken${dayStatus(s).label ? ` (${dayStatus(s).label})` : ''}. Pick another check-in date.`;
  } else {
    c.from = s;
    c.to = null;
  }
  renderCalendar();
}

function monthGrid(first) {
  const today = todayYmd();
  const { from, to } = state.cal;
  const year = first.getFullYear();
  const month = first.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const lead = (first.getDay() + 6) % 7; // Monday first
  const cells = [];
  for (let i = 0; i < lead; i++) cells.push(h('span', { class: 'day day--blank' }));
  for (let d = 1; d <= daysInMonth; d++) {
    const s = ymd(new Date(year, month, d));
    const st = dayStatus(s);
    const past = s < today;
    const cls = ['day'];
    if (past) cls.push('day--past');
    else if (st) cls.push(`day--${st.status}`);
    else cls.push('day--free');
    if (s === today) cls.push('day--today');
    if (from && s === from) cls.push('day--start');
    if (to && s === to) cls.push('day--end');
    if (from && to && s > from && s < to) cls.push('day--inrange');
    const label = `${fmtDate(s, { weekday: 'long', day: 'numeric', month: 'long' })}: ${past ? 'past' : st ? st.label || st.status : 'available'}`;
    cells.push(h('button', { type: 'button', class: cls.join(' '), disabled: past, title: st?.label || null, 'aria-label': label, onclick: () => onDayClick(s) }, String(d)));
  }
  return h(
    'div',
    { class: 'month' },
    h('h4', { class: 'month__title' }, first.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })),
    h('div', { class: 'month__dow' }, ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((x) => h('span', null, x))),
    h('div', { class: 'month__grid' }, cells),
  );
}

function upcomingBlocks() {
  const today = todayYmd();
  const dates = Object.keys(state.data.calendar || {}).filter((d) => d >= today).sort();
  const blocks = [];
  for (const d of dates) {
    const st = dayStatus(d);
    const last = blocks[blocks.length - 1];
    if (last && addDays(last.to, 1) === d && last.status === st.status && last.label === st.label) last.to = d;
    else blocks.push({ from: d, to: d, status: st.status, label: st.label });
  }
  return blocks.slice(0, 8);
}

function renderCalendar() {
  const root = document.getElementById('calendar');
  if (!root) return;
  const c = state.cal;
  const base = new Date();
  base.setDate(1);
  const first = new Date(base.getFullYear(), base.getMonth() + c.offset, 1);
  const second = new Date(first.getFullYear(), first.getMonth() + 1, 1);

  let summary;
  if (c.from && c.to) {
    const n = nightsBetween(c.from, c.to);
    summary = h(
      'div',
      { class: 'calsum calsum--ready' },
      h('div', null, h('strong', null, `${fmtDate(c.from)} → ${fmtDate(c.to)}`), h('span', { class: 'muted' }, ` · ${n} night${n === 1 ? '' : 's'} · Total: £0 (wine not included)`)),
      h('div', { class: 'calsum__actions' }, h('button', { type: 'button', class: 'btn btn--ghost', onclick: () => { c.from = c.to = null; c.msg = ''; renderCalendar(); } }, 'Clear'), requestButton('Request these dates on WhatsApp')),
    );
  } else if (c.from) {
    summary = h('div', { class: 'calsum' }, h('span', null, `Check-in ${fmtDate(c.from)}. Now pick your check-out date.`));
  } else {
    summary = h('div', { class: 'calsum' }, h('span', null, 'Tap a check-in date, then a check-out date.'), requestButton('Ask about dates', 'btn btn--ghost'));
  }

  const blocks = upcomingBlocks();
  const parts = [
    h(
      'div',
      { class: 'cal__nav' },
      h('button', { type: 'button', class: 'btn btn--ghost', disabled: c.offset <= 0, onclick: () => { c.offset--; renderCalendar(); }, 'aria-label': 'Previous month' }, '‹'),
      h('div', { class: 'legend' }, h('span', null, h('i', { class: 'swatch swatch--free' }), 'Available'), h('span', null, h('i', { class: 'swatch swatch--booked' }), 'Booked'), h('span', null, h('i', { class: 'swatch swatch--unavailable' }), 'Unavailable')),
      h('button', { type: 'button', class: 'btn btn--ghost', disabled: c.offset >= 18, onclick: () => { c.offset++; renderCalendar(); }, 'aria-label': 'Next month' }, '›'),
    ),
    h('div', { class: 'cal__months' }, monthGrid(first), monthGrid(second)),
    c.msg ? h('p', { class: 'calmsg', role: 'status' }, c.msg) : null,
    summary,
    blocks.length
      ? h(
          'div',
          { class: 'upcoming' },
          h('h4', null, 'Coming up'),
          h('ul', null, blocks.map((b) => h('li', null, h('i', { class: `swatch swatch--${b.status}` }), h('strong', null, b.from === b.to ? fmtDate(b.from) : `${fmtDate(b.from)} – ${fmtDate(b.to)}`), ' · ', b.label || (b.status === 'booked' ? 'Booked' : 'Unavailable')))),
        )
      : null,
  ];
  root.replaceChildren(...parts.filter(Boolean));

  const sb = document.getElementById('sb-dates');
  if (sb) sb.textContent = c.from ? `${fmtDate(c.from)} — ${c.to ? fmtDate(c.to) : 'Check-out date'}` : 'Check-in date — Check-out date';
}

function renderAvailability() {
  return section('availability', 'Availability', h('p', { class: 'muted' }, 'Live from the hosts. Pick your dates and we will open WhatsApp with a ready-made message.'), h('div', { id: 'calendar', class: 'card cal' }));
}

// Full-screen list of every photo (the page itself only has room for 4).
function openPhotos(photos, start) {
  const dlg = h(
    'dialog',
    { class: 'photos', 'aria-label': 'All photos' },
    h('div', { class: 'photos__bar' }, h('strong', null, `${photos.length} photo${photos.length === 1 ? '' : 's'}`), h('button', { type: 'button', class: 'btn btn--ghost btn--tiny', onclick: () => dlg.close() }, 'Close ✕')),
    h('div', { class: 'photos__list' }, photos.map((p, i) => h('figure', { id: `photo-${i}` }, h('img', { src: safeUrl(p.src), alt: p.alt || 'Photo', loading: 'lazy' }), p.alt ? h('figcaption', null, p.alt) : null))),
  );
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', () => dlg.remove());
  document.body.append(dlg);
  dlg.showModal();
  dlg.querySelector(`#photo-${start}`)?.scrollIntoView();
}

// ---------- Guest details (locked behind the guest code) ----------

function renderGuestBox() {
  const p = state.data.private;
  if (!p) {
    const input = h('input', { type: 'password', name: 'code', autocomplete: 'off', placeholder: 'Guest code', required: true, 'aria-label': 'Guest code' });
    const msg = h('p', { class: 'formmsg', role: 'status' });
    const form = h(
      'form',
      {
        class: 'unlock',
        onsubmit: async (e) => {
          e.preventDefault();
          msg.textContent = 'Checking…';
          const res = await fetch('/api/guest/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: input.value }) });
          const out = await res.json().catch(() => ({}));
          if (res.ok) await load();
          else msg.textContent = out.error || 'That did not work.';
        },
      },
      input,
      h('button', { class: 'btn btn--primary', type: 'submit' }, 'Unlock'),
    );
    return h(
      'div',
      { class: 'card guestbox guestbox--locked', id: 'guest-details' },
      h('div', { class: 'guestbox__intro' }, h('h3', null, '🔒 Staying with us?'), h('p', { class: 'muted' }, 'Enter the guest code we sent you to see the full address, Wi-Fi and our UK numbers.')),
      h('div', { class: 'guestbox__form' }, form, msg),
    );
  }

  const row = (label, value, opts = {}) =>
    h(
      'div',
      { class: 'kv' },
      h('dt', null, label),
      h('dd', null, value ? h('span', { class: opts.mono ? 'mono' : null }, value) : h('span', { class: 'muted' }, 'Not set yet'), value && opts.copy ? h('button', { type: 'button', class: 'btn btn--tiny', onclick: (e) => { navigator.clipboard?.writeText(value); e.target.textContent = 'Copied ✓'; } }, 'Copy') : null),
    );
  const phones = (p.phones || []).filter((x) => x.number);
  return h(
    'div',
    { class: 'card guestbox', id: 'guest-details' },
    h('div', { class: 'guestbox__head' }, h('h3', null, '🔓 Your guest details'), h('button', { type: 'button', class: 'btn btn--ghost btn--tiny', onclick: async () => { await fetch('/api/guest/logout', { method: 'POST' }); await load(); } }, 'Lock again')),
    h(
      'dl',
      null,
      row('Address', p.address, { copy: true }),
      row('Wi-Fi network', p.wifiNetwork, { mono: true, copy: true }),
      row('Wi-Fi password', p.wifiPassword, { mono: true, copy: true }),
      h('div', { class: 'kv' }, h('dt', null, 'Call us (UK)'), h('dd', null, phones.length ? phones.map((x) => h('div', null, `${x.name}: `, link(x.number, `tel:${x.number.replace(/[^\d+]/g, '')}`, 'textlink'))) : h('span', { class: 'muted' }, 'Not set yet'))),
      (p.extras || []).filter((x) => x.label && x.value).map((x) => row(x.label, x.value, { copy: true })),
    ),
  );
}

function renderHouse() {
  const items = state.data.public.houseInfo || [];
  return section('house', 'House info', h('div', { class: 'features' }, items.map((f) => h('div', { class: 'feature' }, h('span', { class: 'feature__icon', 'aria-hidden': 'true' }, f.icon), h('div', null, h('strong', null, f.title), h('p', null, f.text))))));
}

function renderGuide() {
  const g = state.data.public.guide || {};
  return section(
    'guide',
    'Things to do & eat around Oxford',
    h('p', { class: 'lead' }, g.intro),
    (g.categories || []).map((cat) =>
      h(
        'div',
        { class: 'guidecat' },
        h('h3', { class: 'subhead' }, `${cat.icon || ''} ${cat.name}`),
        h(
          'div',
          { class: 'cards' },
          (cat.items || []).map((it) =>
            h(
              'article',
              { class: 'card place' },
              h('div', { class: 'place__top' }, h('span', { class: 'chip' }, it.tag), it.distance ? h('small', { class: 'muted' }, it.distance) : null),
              h('h4', null, safeUrl(it.url) ? link(it.name, it.url) : it.name),
              h('p', null, it.text),
            ),
          ),
        ),
      ),
    ),
    h('div', { class: 'card askus' }, h('div', null, h('strong', null, 'Want tailored recommendations?'), h('p', { class: 'muted' }, 'Tell us what you like and we will point you at the right pub, walk or college.')), requestButton('Ask us on WhatsApp', 'btn btn--ghost')),
  );
}

function renderReviews() {
  const r = state.data.reviews || { categories: [], items: [] };
  const score = overallScore();
  if (!score && !r.categories.length) return null;
  return section(
    'reviews',
    'Guest reviews',
    score ? h('div', { class: 'revhead' }, scoreBadge(score, true), h('div', null, h('strong', null, scoreWord(score)), h('span', { class: 'muted' }, ` · ${r.items.length} verified* review${r.items.length === 1 ? '' : 's'}`), h('small', { class: 'muted revhead__note' }, '*verified by the hosts, who are not impartial'))) : null,
    h(
      'div',
      { class: 'bars' },
      r.categories.map((cat) => {
        const fill = h('span', { class: `bar__fill${Number(cat.score) < 7 ? ' bar__fill--low' : ''}` });
        fill.style.width = `${Math.max(0, Math.min(10, Number(cat.score) || 0)) * 10}%`;
        return h('div', { class: 'bar' }, h('div', { class: 'bar__label' }, h('span', null, cat.label), h('strong', null, Number(cat.score).toFixed(1))), h('div', { class: 'bar__track' }, fill));
      }),
    ),
    h(
      'div',
      { class: 'cards cards--reviews' },
      r.items.map((it) =>
        h(
          'article',
          { class: 'card review' },
          h('div', { class: 'review__who' }, h('span', { class: 'review__avatar', 'aria-hidden': 'true' }, it.avatar || '🙂'), h('div', null, h('strong', null, it.name), h('small', { class: 'muted' }, [it.tag, it.stay].filter(Boolean).join(' · '))), scoreBadge(it.score)),
          h('h4', null, `“${it.title}”`),
          it.liked ? h('p', { class: 'review__good' }, h('span', { 'aria-label': 'Liked' }, '😊 '), it.liked) : null,
          it.disliked ? h('p', { class: 'review__bad' }, h('span', { 'aria-label': 'Disliked' }, '😐 '), it.disliked) : null,
        ),
      ),
    ),
  );
}

function renderContact() {
  const c = state.data.public.contact || {};
  const hosts = c.hosts || [];
  const priv = state.data.private;
  return section(
    'contact',
    'Contact & emergencies',
    h('p', { class: 'lead' }, c.intro),
    h(
      'div',
      { class: 'cards' },
      hosts.map((x) => {
        const ok = (x.whatsapp || '').replace(/\D/g, '').length >= 8;
        return h(
          'div',
          { class: 'card contactcard' },
          h('strong', null, x.name),
          ok ? h('a', { class: 'btn btn--whatsapp', href: whatsappUrl(x.whatsapp, c.generalTemplate || 'Hi!'), target: '_blank', rel: 'noopener noreferrer' }, '💬 WhatsApp') : h('p', { class: 'muted' }, 'WhatsApp number coming soon'),
        );
      }),
      h(
        'div',
        { class: 'card contactcard' },
        h('strong', null, '📞 UK phone numbers'),
        priv ? h('a', { class: 'textlink', href: '#guest-details' }, 'See your guest details ↑') : h('a', { class: 'textlink', href: '#guest-details' }, 'Unlock with your guest code ↑'),
      ),
    ),
    h('h3', { class: 'subhead' }, 'If something goes wrong'),
    h('div', { class: 'cards' }, (c.emergency || []).map((e) => h('div', { class: 'card emergency' }, h('strong', null, `${e.icon || ''} ${e.title}`), h('p', null, e.text)))),
  );
}

// ---------- Boot ----------

function render() {
  const pub = state.data.public;
  document.title = `${pub.listing.title} · Headington, Oxford`;
  const logo = document.getElementById('logo');
  logo.replaceChildren(pub.brand?.name || 'Coldham Manor', h('span', null, pub.brand?.suffix || 'BnB'));
  const place = document.getElementById('sb-place');
  if (place) place.textContent = `${pub.listing.title} · Headington, Oxford`;

  document.getElementById('app').replaceChildren(
    ...[renderOverview(), renderRoom(), renderAvailability(), renderHouse(), renderGuide(), renderReviews(), renderContact(), renderFab()].filter(Boolean),
  );
  renderCalendar();
}

async function load() {
  try {
    const res = await fetch('/api/content', { credentials: 'same-origin' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    state.data = await res.json();
    render();
  } catch (err) {
    console.error(err);
    document.getElementById('app').replaceChildren(h('p', { class: 'loading' }, 'Could not load the page. Try refreshing. (If it keeps happening, WhatsApp the hosts.)'));
  }
}

document.getElementById('searchbar')?.addEventListener('submit', (e) => {
  e.preventDefault();
  document.getElementById('availability')?.scrollIntoView({ behavior: 'smooth' });
});

load();
