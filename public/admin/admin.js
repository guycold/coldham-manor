// Coldham Manor BnB: admin editor. Forms are generated from the schemas below,
// so adding a field = adding one line to a schema (and using it in app.js).

'use strict';

const $ = (id) => document.getElementById(id);
const docs = {}; // public, private, calendar, reviews (as loaded from the server)
const dirty = new Set();
let currentTab = 'calendar';

function h(tag, props, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'value') el.value = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat(Infinity)) {
    if (c == null || c === false || c === '') continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

// ---------- Schemas ----------
// type: text (default) | textarea | number | url | strings (list of text) | list (list of objects) | object

const F = {
  iconText: [{ key: 'icon', label: 'Emoji', short: true }, { key: 'text', label: 'Text' }],
  iconTitleText: [{ key: 'icon', label: 'Emoji', short: true }, { key: 'title', label: 'Title' }, { key: 'text', label: 'Text', type: 'textarea' }],
};

const TABS = [
  { id: 'calendar', label: '📅 Calendar', doc: 'calendar', custom: renderCalendarEditor },
  {
    id: 'reviews',
    label: '⭐ Reviews',
    doc: 'reviews',
    fields: [
      { key: 'categories', label: 'Category ratings (0–10)', type: 'list', summary: 'label', fields: [{ key: 'label', label: 'Category' }, { key: 'score', label: 'Score', type: 'number', short: true }] },
      {
        key: 'items',
        label: 'Reviews',
        type: 'list',
        summary: 'name',
        fields: [
          { key: 'name', label: 'Name (first name only: the site is public)' },
          { key: 'avatar', label: 'Emoji', short: true },
          { key: 'tag', label: 'Tag (e.g. Family, Solo traveller)' },
          { key: 'stay', label: 'Stay (e.g. 3 nights)' },
          { key: 'score', label: 'Score (0–10)', type: 'number', short: true },
          { key: 'title', label: 'Headline' },
          { key: 'liked', label: '😊 Liked', type: 'textarea' },
          { key: 'disliked', label: '😐 Disliked', type: 'textarea' },
        ],
      },
    ],
  },
  {
    id: 'listing',
    label: '🏠 Listing & room',
    doc: 'public',
    fields: [
      { key: 'brand', label: 'Logo', type: 'object', fields: [{ key: 'name', label: 'Name' }, { key: 'suffix', label: 'Yellow bit' }] },
      {
        key: 'listing',
        label: 'Listing',
        type: 'object',
        fields: [
          { key: 'title', label: 'Title' },
          { key: 'type', label: 'Property type' },
          { key: 'stars', label: 'Stars', type: 'number', short: true },
          { key: 'starsNote', label: 'Stars note' },
          { key: 'areaLine', label: 'Location line (public, so keep it vague)' },
          { key: 'mapUrl', label: 'Map link', type: 'url' },
          { key: 'hostedBy', label: 'Hosted by' },
          { key: 'hostBlurb', label: 'Host blurb' },
          { key: 'demandLine', label: '🔥 Demand line' },
          { key: 'intro', label: 'Intro', type: 'textarea' },
          { key: 'priceWas', label: 'Price (struck through)', short: true },
          { key: 'priceNow', label: 'Price (real)', short: true },
          { key: 'priceUnit', label: 'Price unit', short: true },
          { key: 'priceNote', label: 'Price note' },
          { key: 'perks', label: 'Green perks', type: 'strings' },
          { key: 'highlights', label: 'Popular facilities', type: 'list', summary: 'text', fields: F.iconText },
          {
            key: 'funFact',
            label: 'Fun fact box',
            type: 'object',
            fields: [{ key: 'title', label: 'Title' }, { key: 'text', label: 'Text', type: 'textarea' }, { key: 'linkText', label: 'Link text' }, { key: 'url', label: 'Link', type: 'url' }],
          },
          {
            key: 'photos',
            label: 'Photos (the first 4 show on the page, the rest under "Show all photos"; drag order with ↑ ↓)',
            type: 'list',
            summary: 'alt',
            thumb: 'src',
            upload: true,
            fields: [{ key: 'alt', label: 'Description, e.g. The garden in spring' }, { key: 'src', label: 'Image address (filled in for you)' }],
          },
        ],
      },
      {
        key: 'room',
        label: 'Room',
        type: 'object',
        fields: [
          { key: 'name', label: 'Room name' },
          { key: 'summary', label: 'Summary line' },
          { key: 'features', label: 'Room features', type: 'list', summary: 'title', fields: F.iconTitleText },
          { key: 'extras', label: 'Extras', type: 'list', summary: 'title', fields: [{ key: 'icon', label: 'Emoji', short: true }, { key: 'title', label: 'Extra' }, { key: 'price', label: 'Price', short: true }] },
        ],
      },
    ],
  },
  { id: 'house', label: '🧭 House info', doc: 'public', fields: [{ key: 'houseInfo', label: 'House info cards', type: 'list', summary: 'title', fields: F.iconTitleText }] },
  {
    id: 'guide',
    label: '🗺️ Oxford guide',
    doc: 'public',
    fields: [
      {
        key: 'guide',
        label: 'Oxford guide',
        type: 'object',
        fields: [
          { key: 'intro', label: 'Intro', type: 'textarea' },
          {
            key: 'categories',
            label: 'Categories',
            type: 'list',
            summary: 'name',
            fields: [
              { key: 'icon', label: 'Emoji', short: true },
              { key: 'name', label: 'Category name' },
              {
                key: 'items',
                label: 'Places',
                type: 'list',
                summary: 'name',
                fields: [
                  { key: 'name', label: 'Name' },
                  { key: 'tag', label: 'Tag (e.g. Pub)' },
                  { key: 'distance', label: 'Distance (e.g. 2 min walk)' },
                  { key: 'text', label: 'Why go', type: 'textarea' },
                  { key: 'url', label: 'Link (optional)', type: 'url' },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'contact',
    label: '💬 Contact',
    doc: 'public',
    fields: [
      {
        key: 'contact',
        label: 'Contact',
        type: 'object',
        fields: [
          { key: 'intro', label: 'Intro', type: 'textarea' },
          {
            key: 'hosts',
            label: 'Hosts (WhatsApp is public: the Request Dates button needs it)',
            type: 'list',
            summary: 'name',
            fields: [{ key: 'name', label: 'Name' }, { key: 'whatsapp', label: 'WhatsApp number with country code, e.g. +972 50 123 4567' }],
          },
          { key: 'ctaTitle', label: 'Green banner headline (under the title)' },
          { key: 'ctaText', label: 'Green banner small text', type: 'textarea' },
          { key: 'requestTemplate', label: 'Message when dates are picked ({from}, {to}, {nights} get filled in)', type: 'textarea' },
          { key: 'generalTemplate', label: 'Message with no dates', type: 'textarea' },
          { key: 'emergency', label: 'Emergency info', type: 'list', summary: 'title', fields: F.iconTitleText },
        ],
      },
    ],
  },
  {
    id: 'private',
    label: '🔒 Guest details',
    doc: 'private',
    note: 'Only visible to people who enter the guest code. Change the code itself with: npx wrangler secret put GUEST_CODE',
    fields: [
      { key: 'address', label: 'Full address', type: 'textarea' },
      { key: 'wifiNetwork', label: 'Wi-Fi network' },
      { key: 'wifiPassword', label: 'Wi-Fi password' },
      { key: 'phones', label: 'UK phone numbers', type: 'list', summary: 'name', fields: [{ key: 'name', label: 'Name' }, { key: 'number', label: 'Number, e.g. 07700 900123' }] },
      {
        key: 'extras',
        label: 'Extra details (door code, where the spare key is, bin day…)',
        type: 'list',
        summary: 'label',
        fields: [{ key: 'label', label: 'Label, e.g. Door code' }, { key: 'value', label: 'Value', type: 'textarea' }],
      },
    ],
  },
];

// ---------- Generic form builder ----------

function blank(fields) {
  const o = {};
  for (const f of fields) o[f.key] = f.type === 'list' || f.type === 'strings' ? [] : f.type === 'object' ? blank(f.fields) : f.type === 'number' ? 0 : '';
  return o;
}

function markDirty(doc) {
  dirty.add(doc);
  $('savebar').hidden = false;
  $('save-status').textContent = 'Unsaved changes';
}

function renderFields(obj, fields, doc) {
  return fields.map((f) => renderField(obj, f, doc));
}

function renderField(obj, f, doc) {
  const type = f.type || 'text';
  if (type === 'object') {
    if (!obj[f.key] || typeof obj[f.key] !== 'object') obj[f.key] = blank(f.fields);
    return h('fieldset', { class: 'fs' }, h('legend', null, f.label), renderFields(obj[f.key], f.fields, doc));
  }
  if (type === 'list' || type === 'strings') {
    if (!Array.isArray(obj[f.key])) obj[f.key] = [];
    const box = h('div', { class: 'list' });
    renderList(box, obj[f.key], f, doc);
    return h('fieldset', { class: 'fs' }, h('legend', null, f.label), box);
  }
  const id = `f${Math.random().toString(36).slice(2)}`;
  const input =
    type === 'textarea'
      ? h('textarea', { id, rows: 3, value: obj[f.key] ?? '' })
      : h('input', { id, type: type === 'number' ? 'number' : 'text', step: type === 'number' ? '0.1' : null, inputmode: type === 'url' ? 'url' : null, value: obj[f.key] ?? '' });
  input.addEventListener('input', () => {
    obj[f.key] = type === 'number' ? (input.value === '' ? 0 : Number(input.value)) : input.value;
    markDirty(doc);
  });
  return h('div', { class: `field${f.short ? ' field--short' : ''}` }, h('label', { for: id }, f.label), input);
}

function renderList(box, arr, f, doc) {
  const rerender = () => {
    renderList(box, arr, f, doc);
    markDirty(doc);
  };
  const controls = (i) =>
    h(
      'span',
      { class: 'list__ctrl' },
      h('button', { type: 'button', class: 'btn btn--tiny btn--ghost', disabled: i === 0, title: 'Move up', onclick: () => { [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]]; rerender(); } }, '↑'),
      h('button', { type: 'button', class: 'btn btn--tiny btn--ghost', disabled: i === arr.length - 1, title: 'Move down', onclick: () => { [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]]; rerender(); } }, '↓'),
      h('button', { type: 'button', class: 'btn btn--tiny btn--danger', title: 'Delete', onclick: () => { if (confirm('Delete this item?')) { arr.splice(i, 1); rerender(); } } }, '✕'),
    );

  const rows = arr.map((item, i) => {
    if (f.type === 'strings') {
      const input = h('input', { type: 'text', value: item ?? '' });
      input.addEventListener('input', () => { arr[i] = input.value; markDirty(doc); });
      return h('div', { class: 'list__string' }, input, controls(i));
    }
    const title = h('span', { class: 'list__title' }, (f.summary && item[f.summary]) || `Item ${i + 1}`);
    const thumb = f.thumb && /^\/(?!\/)/.test(item[f.thumb] || '') ? h('img', { class: 'list__thumb', src: item[f.thumb], alt: '' }) : null;
    const det = h('details', { class: 'list__item' }, h('summary', null, thumb, title, controls(i)), h('div', { class: 'list__body' }, renderFields(item, f.fields, doc)));
    det.addEventListener('input', () => { title.textContent = (f.summary && item[f.summary]) || `Item ${i + 1}`; });
    return det;
  });

  box.replaceChildren(
    ...rows,
    ...(f.upload ? [uploadButton(arr, rerender)] : []),
    h(
      'button',
      {
        type: 'button',
        class: 'btn btn--ghost btn--tiny list__add',
        onclick: () => {
          arr.push(f.type === 'strings' ? '' : blank(f.fields));
          rerender();
          const last = box.querySelectorAll('details.list__item');
          if (last.length) last[last.length - 1].open = true;
        },
      },
      f.upload ? '+ Add by address' : '+ Add',
    ),
  );
}

// ---------- Photo upload ----------
// Photos are shrunk to max 1600px and re-encoded as JPEG in the browser before upload.
// Re-encoding drops all metadata, including the GPS location phones add.

async function shrinkPhoto(file) {
  const bmp = await createImageBitmap(file); // applies the phone's rotation
  const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close?.();
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('could not convert'))), 'image/jpeg', 0.85));
}

function uploadButton(arr, rerender) {
  const status = h('span', { class: 'muted upload__status' });
  const input = h('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true });
  input.addEventListener('change', async () => {
    const files = [...input.files];
    input.value = '';
    let done = 0;
    for (const file of files) {
      status.textContent = `Uploading ${done + 1} of ${files.length}…`;
      try {
        const blob = await shrinkPhoto(file);
        const { src } = await api('/api/admin/photo', { method: 'POST', headers: { 'Content-Type': 'image/jpeg' }, body: blob });
        arr.push({ alt: '', src });
        done++;
      } catch (err) {
        alert(`Couldn't upload ${file.name}: ${err.message}. JPEG or PNG works best (on a Mac, export HEIC photos as JPEG first).`);
      }
    }
    if (done) {
      rerender();
      $('save-status').textContent = `${done} photo${done === 1 ? '' : 's'} uploaded. Add a description, then Save changes.`;
    } else status.textContent = '';
  });
  return h('div', { class: 'upload' }, h('button', { type: 'button', class: 'btn btn--primary', onclick: () => input.click() }, '📷 Upload photos'), input, status);
}

// ---------- Calendar editor ----------

const cal = { offset: 0, selected: new Set(), anchor: null, status: 'booked', label: '' };
const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseYmd = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const fmt = (s) => parseYmd(s).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

function renderCalendarEditor(panel) {
  const calendar = docs.calendar;
  const today = ymd(new Date());

  const clickDay = (s, ev) => {
    if (ev.shiftKey && cal.anchor) {
      let [a, b] = [cal.anchor, s].sort();
      for (let d = parseYmd(a); ymd(d) <= b; d.setDate(d.getDate() + 1)) cal.selected.add(ymd(d));
    } else if (cal.selected.has(s)) {
      cal.selected.delete(s);
    } else {
      cal.selected.add(s);
      cal.anchor = s;
      if (cal.selected.size === 1 && calendar[s]) {
        cal.status = calendar[s].status;
        cal.label = calendar[s].label;
      }
    }
    draw();
  };

  const month = (first) => {
    const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < (first.getDay() + 6) % 7; i++) cells.push(h('span'));
    for (let d = 1; d <= days; d++) {
      const s = ymd(new Date(first.getFullYear(), first.getMonth(), d));
      const st = calendar[s];
      const cls = ['aday', st ? `aday--${st.status}` : 'aday--free'];
      if (cal.selected.has(s)) cls.push('aday--sel');
      if (s < today) cls.push('aday--past');
      cells.push(h('button', { type: 'button', class: cls.join(' '), title: st?.label || 'Available', onclick: (e) => clickDay(s, e) }, h('b', null, String(d)), st?.label ? h('small', null, st.label) : null));
    }
    return h(
      'div',
      { class: 'amonth' },
      h('h4', null, first.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })),
      h('div', { class: 'amonth__grid amonth__dow' }, ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((x) => h('span', null, x))),
      h('div', { class: 'amonth__grid' }, cells),
    );
  };

  const draw = () => {
    const base = new Date();
    base.setDate(1);
    const months = [0, 1, 2].map((i) => new Date(base.getFullYear(), base.getMonth() + cal.offset + i, 1));

    const statusSel = h('select', { 'aria-label': 'Status' }, [['booked', 'Booked'], ['unavailable', 'Unavailable'], ['available', 'Available (clear)']].map(([v, t]) => h('option', { value: v, selected: cal.status === v }, t)));
    statusSel.addEventListener('change', () => { cal.status = statusSel.value; });
    const labelIn = h('input', { type: 'text', maxlength: 120, placeholder: 'Label shown to visitors, e.g. Booked: Cousin Sarah', value: cal.label });
    labelIn.addEventListener('input', () => { cal.label = labelIn.value; });

    const apply = () => {
      if (!cal.selected.size) return alert('Click some dates first.');
      for (const s of cal.selected) {
        if (cal.status === 'available') delete calendar[s];
        else calendar[s] = { status: cal.status, label: cal.label.trim() || (cal.status === 'booked' ? 'Booked' : 'Unavailable') };
      }
      cal.selected.clear();
      markDirty('calendar');
      draw();
    };

    const entries = Object.keys(calendar).filter((d) => d >= today).sort();
    panel.replaceChildren(
      h('p', { class: 'muted' }, 'Click dates to select them (Shift+click selects a range), choose a status and label, then Apply. Remember to Save.'),
      h(
        'div',
        { class: 'card acal__tools' },
        h('strong', null, `${cal.selected.size} selected`),
        statusSel,
        labelIn,
        h('button', { type: 'button', class: 'btn btn--primary', onclick: apply }, 'Apply'),
        h('button', { type: 'button', class: 'btn btn--ghost', onclick: () => { cal.selected.clear(); draw(); } }, 'Clear selection'),
      ),
      h(
        'div',
        { class: 'acal__nav' },
        h('button', { type: 'button', class: 'btn btn--ghost', onclick: () => { cal.offset--; draw(); } }, '‹ Earlier'),
        h('button', { type: 'button', class: 'btn btn--ghost', onclick: () => { cal.offset = 0; draw(); } }, 'Today'),
        h('button', { type: 'button', class: 'btn btn--ghost', onclick: () => { cal.offset++; draw(); } }, 'Later ›'),
      ),
      h('div', { class: 'acal__months' }, months.map(month)),
      h(
        'div',
        { class: 'card' },
        h('h3', null, 'Upcoming entries'),
        entries.length
          ? h('ul', { class: 'acal__list' }, entries.map((d) => h('li', null, h('span', { class: `swatch swatch--${calendar[d].status}` }), h('span', null, `${fmt(d)}: ${calendar[d].label}`), h('button', { type: 'button', class: 'btn btn--tiny btn--danger', onclick: () => { delete calendar[d]; markDirty('calendar'); draw(); } }, 'Remove'))))
          : h('p', { class: 'muted' }, 'Nothing booked: every future date is available.'),
      ),
    );
  };
  draw();
}

// ---------- Tabs, load, save ----------

function renderTabs() {
  $('tabs').replaceChildren(...TABS.map((t) => h('button', { type: 'button', class: `admin__tab${t.id === currentTab ? ' admin__tab--active' : ''}`, onclick: () => { currentTab = t.id; renderTabs(); renderPanel(); } }, t.label)));
}

function renderPanel() {
  const tab = TABS.find((t) => t.id === currentTab);
  const panel = h('div', { class: 'admin__panel' });
  $('panel').replaceChildren(panel);
  if (tab.custom) return tab.custom(panel);
  panel.append(tab.note ? h('p', { class: 'admin__note' }, tab.note) : '', ...renderFields(docs[tab.doc], tab.fields, tab.doc));
}

async function api(path, opts = {}) {
  const res = await fetch(path, { credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, ...opts });
  const body = await res.json().catch(() => ({}));
  if (res.status === 401 && path !== '/api/admin/login') showLogin('Your session expired. Log in again (unsaved changes are still on this page).');
  if (!res.ok) throw new Error(body.error || `HTTP ${res.status}`);
  return body;
}

async function save() {
  const btn = $('save');
  btn.disabled = true;
  $('save-status').textContent = 'Saving…';
  try {
    for (const doc of [...dirty]) {
      await api(`/api/admin/data/${doc}`, { method: 'PUT', body: JSON.stringify(docs[doc]) });
      dirty.delete(doc);
    }
    $('save-status').textContent = 'Saved ✓ (can take up to a minute to show everywhere)';
    setTimeout(() => { if (!dirty.size) $('savebar').hidden = true; }, 2500);
  } catch (err) {
    $('save-status').textContent = `Not saved: ${err.message}`;
  } finally {
    btn.disabled = false;
  }
}

function showLogin(msg = '') {
  $('login').hidden = false;
  $('editor').hidden = true;
  $('admin-actions').hidden = true;
  $('login-msg').textContent = msg;
}

async function showEditor() {
  Object.assign(docs, await api('/api/admin/data'));
  $('login').hidden = true;
  $('editor').hidden = false;
  $('admin-actions').hidden = false;
  renderTabs();
  renderPanel();
}

$('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  $('login-msg').textContent = 'Checking…';
  try {
    await api('/api/admin/login', { method: 'POST', body: JSON.stringify({ password: $('password').value }) });
    $('password').value = '';
    if (dirty.size) { // re-login after expiry: keep the unsaved edits on screen
      $('login').hidden = true;
      $('editor').hidden = false;
      $('admin-actions').hidden = false;
    } else await showEditor();
  } catch (err) {
    $('login-msg').textContent = err.message;
  }
});

$('logout').addEventListener('click', async () => {
  if (dirty.size && !confirm('You have unsaved changes. Log out anyway?')) return;
  await api('/api/admin/logout', { method: 'POST' }).catch(() => {});
  dirty.clear();
  $('savebar').hidden = true;
  showLogin();
});

$('save').addEventListener('click', save);
window.addEventListener('beforeunload', (e) => { if (dirty.size) e.preventDefault(); });

(async () => {
  try {
    const { admin } = await api('/api/admin/session');
    if (admin) await showEditor();
    else showLogin();
  } catch {
    showLogin('Could not reach the server.');
  }
})();
