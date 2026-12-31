import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/archivo/wdth-italic.css';
import '@fontsource-variable/jetbrains-mono/index.css';
import '../styles/tokens.css';
import '../styles/base.css';
import './tokens.css';
import './chrome.css';
import './app.css';

import gsap from 'gsap';
import { devCapture } from './dev.js';
import { initButtons } from '../js/ui.js';
import { initPageLinks } from '../js/page-motion.js';
import { createReadout } from './readout.js';
import { COMPANY, YARDS, STATES, SETTINGS, MATERIALS, MATERIAL_INDEX, nextNumber } from './demo-data.js';

devCapture(gsap);

const $ = (s, scope = document) => scope.querySelector(s);
const $$ = (s, scope = document) => [...scope.querySelectorAll(s)];
// ?still (dev only) renders what reduced-motion visitors see: every element in its final state
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches || (import.meta.env.DEV && new URLSearchParams(location.search).has('still'));
const KEY = 'creston-store-demo-v2';
const GUIDE_KEY = 'creston-store-guide';
const EPS = 0.0005;

/* ---------- formatting ---------- */
const t3 = (n) => n.toLocaleString('en-IN', { minimumFractionDigits: 3, maximumFractionDigits: 3 });
const inr = (n) => `₹${Math.round(n).toLocaleString('en-IN')}`;
// crore and lakh, the way Indian businesses read large sums
const inrShort = (n) => (n >= 1e7 ? `₹${(n / 1e7).toFixed(2)} Cr` : n >= 1e5 ? `₹${(n / 1e5).toFixed(2)} L` : inr(n));
const dayFmt = new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short' });
const timeFmt = new Intl.DateTimeFormat('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false });
const when = (at) => {
  const d = new Date(at);
  const today = new Date().toDateString() === d.toDateString();
  return today ? `Today ${timeFmt.format(d)}` : `${dayFmt.format(d)} ${timeFmt.format(d)}`;
};
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const yardName = (loc) => {
  const [y, bay] = loc.split(':');
  return `${YARDS.find((x) => x.id === y)?.name ?? y} · ${bay}`;
};
const TYPE_LABEL = { receipt: 'Receipt', transfer: 'Transfer', sale: 'Sale', adjust: 'Adjustment' };

/* ---------- state: items and the ledger are all that is stored ---------- */
let state = load();
let lastNew = null;
let shownOnHand = 0;
const filters = { yard: 'all', query: '', type: 'all' };

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved && Array.isArray(saved.items) && Array.isArray(saved.movements)) return saved;
  } catch {
    /* corrupt or private mode: start empty */
  }
  return { items: [], movements: [] };
}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* private mode: the session still works */
  }
}

const itemOf = (id) => state.items.find((i) => i.id === id) ?? { name: 'Removed item', spec: '', hsn: '', gst: 0, reorder: 0 };
const itemLabel = (i) => (i.spec ? `${i.name} ${i.spec}` : i.name);

/* stock on hand, by batch and place, as the sum of every movement */
function balances() {
  const map = new Map();
  const add = (m, loc, q) => {
    const key = `${m.item}|${m.batch}|${loc}`;
    const row = map.get(key) ?? { item: m.item, batch: m.batch, loc, qty: 0 };
    row.qty += q;
    map.set(key, row);
  };
  [...state.movements].sort((a, b) => a.at - b.at).forEach((m) => {
    if (m.type === 'receipt') add(m, m.to, m.qty);
    if (m.type === 'transfer') {
      add(m, m.from, -m.qty);
      add(m, m.to, m.qty);
    }
    if (m.type === 'sale') add(m, m.from, -m.qty);
  });
  return [...map.values()].filter((r) => r.qty > EPS);
}

/* weighted average cost per item, from receipts */
function avgCost() {
  const acc = {};
  state.movements.filter((m) => m.type === 'receipt').forEach((m) => {
    acc[m.item] ??= { q: 0, v: 0 };
    acc[m.item].q += m.qty;
    acc[m.item].v += m.qty * m.rate;
  });
  return Object.fromEntries(Object.entries(acc).map(([k, { q, v }]) => [k, v / q]));
}

function totals(rows) {
  const byItem = {};
  rows.forEach((r) => (byItem[r.item] = (byItem[r.item] ?? 0) + r.qty));
  return byItem;
}

function statusOf(id, byItem) {
  const q = byItem[id] ?? 0;
  if (q <= EPS) return 'out';
  if (q < (itemOf(id).reorder || 0)) return 'low';
  return 'ok';
}

const STATUS_TEXT = { ok: 'In stock', low: 'Below reorder', out: 'Out of stock' };
const statusTag = (s) => `<span class="status status--${s}">${STATUS_TEXT[s]}</span>`;
const has = (type) => state.movements.some((m) => m.type === type);

function emptyBlock(title, text, action = '') {
  return `<div class="empty-state"><p class="empty-state__title">${title}</p><p class="empty-state__text">${text}</p>${action}</div>`;
}
const ACTION = {
  addItem: '<button class="btn btn--primary" type="button" data-add-item data-btn><span class="btn__fill"></span><span class="btn__label">Add item</span></button>',
  receipt: '<button class="btn btn--primary" type="button" data-record-type="receipt" data-btn><span class="btn__fill"></span><span class="btn__label">Record a receipt</span></button>',
};

/* ---------- views ---------- */
const view = $('#view');
const VIEWS = { overview, stock, movements: ledgerView, items: itemsView };
const TITLES = { overview: 'Overview', stock: 'Stock', movements: 'Movements', items: 'Items' };

function startChecklist() {
  const steps = [
    { done: state.items.length > 0, label: 'Add a material you trade', hint: 'Pick from 38 common materials or type your own.', action: '<button class="chk__go" type="button" data-add-item>Add item</button>' },
    { done: has('receipt'), label: 'Receive it into a yard', hint: 'Quantity in tonnes, heat number, cost.', action: '<button class="chk__go" type="button" data-record-type="receipt">Record receipt</button>' },
    { done: has('sale'), label: 'Sell some of it', hint: 'GST splits by place of supply.', action: '<button class="chk__go" type="button" data-record-type="sale">Record sale</button>' },
  ];
  if (steps.every((s) => s.done)) return '';
  const next = steps.findIndex((s) => !s.done);
  return `
    <section class="panel chk" aria-labelledby="chk-title">
      <header class="panel__head">
        <h2 class="panel__title" id="chk-title">Get started <span class="panel__count">${steps.filter((s) => s.done).length} of ${steps.length} done</span></h2>
        <button class="panel__link" type="button" data-guide-start>Show me how</button>
      </header>
      <ol class="chk__list">${steps.map((s, i) => `
        <li class="chk__item ${s.done ? 'is-done' : ''} ${i === next ? 'is-next' : ''}">
          <span class="chk__mark" aria-hidden="true">${s.done ? '<svg class="icon"><use href="#i-check" /></svg>' : i + 1}</span>
          <span class="chk__text"><span class="chk__label">${s.label}</span><span class="chk__hint">${s.hint}</span></span>
          ${s.done ? '<span class="chk__state">Done</span>' : i === next ? s.action : ''}
        </li>`).join('')}</ol>
    </section>`;
}

function overview() {
  const rows = balances();
  const cost = avgCost();
  const byItem = totals(rows);
  const onHand = rows.reduce((s, r) => s + r.qty, 0);
  const value = rows.reduce((s, r) => s + r.qty * (cost[r.item] ?? 0), 0);
  const flagged = state.items.filter((i) => i.reorder > 0 && statusOf(i.id, byItem) !== 'ok');
  const today = state.movements.filter((m) => new Date(m.at).toDateString() === new Date().toDateString()).length;
  const latest = [...state.movements].sort((a, b) => b.at - a.at).slice(0, 6);
  const yards = YARDS.map((y) => {
    const inYard = rows.filter((r) => r.loc.startsWith(`${y.id}:`));
    return { y, qty: inYard.reduce((s, r) => s + r.qty, 0), value: inYard.reduce((s, r) => s + r.qty * (cost[r.item] ?? 0), 0), batches: inYard.length };
  });
  const empty = onHand <= EPS;

  view.innerHTML = `
    <div class="view__grid">
      <div class="strip">
        <div class="readout readout--compact" data-onhand-box role="img" aria-label="Stock on hand: ${t3(onHand)} tonnes">
          <div class="readout__bar"><span>On hand · all yards</span><span class="readout__state ${empty ? '' : 'is-stable'}"><span class="readout__lamp"></span><span>${empty ? 'Empty' : 'Live'}</span></span></div>
          <div class="readout__body"><div class="readout__figure" data-onhand aria-hidden="true"></div><span class="readout__unit" aria-hidden="true">t</span></div>
          <div class="readout__foot readout__foot--split">
            ${yards.map((x) => `<span>${x.y.name} <b>${t3(x.qty)}</b></span>`).join('')}
            <span title="${inr(value)} at weighted average cost">Value <b>${inrShort(value)}</b></span>
            <span>Today <b>${today}</b> ${today === 1 ? 'movement' : 'movements'}</span>
          </div>
        </div>
      </div>

      ${startChecklist()}

      <div class="split">
        <section class="panel" aria-labelledby="attn-title">
          <header class="panel__head"><h2 class="panel__title" id="attn-title">Needs attention${flagged.length ? ` <span class="panel__count">${flagged.length} below reorder</span>` : ''}</h2><a class="panel__link" href="#stock">All stock</a></header>
          <div class="panel__body">
            ${flagged.length ? `<ul class="attn">${flagged.map((i) => `
              <li>
                <span class="attn__name">${esc(i.name)} <span class="muted">${esc(i.spec)}</span></span>
                <span class="attn__meta">${statusTag(statusOf(i.id, byItem))} · reorder at ${t3(i.reorder)} t</span>
                <span class="attn__qty">${t3(byItem[i.id] ?? 0)} t</span>
              </li>`).join('')}</ul>` : `<p class="empty">${state.items.length ? 'Nothing is below its reorder level.' : 'Items you add with a reorder level are watched here.'}</p>`}
          </div>
        </section>

        <section class="panel" aria-labelledby="latest-title">
          <header class="panel__head"><h2 class="panel__title" id="latest-title">Latest movements</h2><a class="panel__link" href="#movements">Open the ledger</a></header>
          ${latest.length ? movementTable(latest, true) : '<p class="empty">Nothing recorded yet. Receipts, transfers and sales appear here as you record them.</p>'}
        </section>
      </div>

      ${empty ? '' : `
      <section class="panel" aria-labelledby="yards-title">
        <header class="panel__head"><h2 class="panel__title" id="yards-title">By yard</h2></header>
        <div class="table-wrap">
          <table class="table">
            <thead><tr><th scope="col">Yard</th><th scope="col" class="num">On hand (t)</th><th scope="col" class="num">Value</th><th scope="col" class="num">Batches</th></tr></thead>
            <tbody>${yards.map((x) => `<tr><th scope="row">${x.y.name}</th><td class="num mono">${t3(x.qty)}</td><td class="num mono">${inr(x.value)}</td><td class="num mono">${x.batches}</td></tr>`).join('')}</tbody>
          </table>
        </div>
      </section>`}
    </div>`;

  const readout = createReadout($('[data-onhand]', view));
  if (reduced || shownOnHand === onHand) readout.set(onHand);
  else {
    const v = { x: shownOnHand };
    readout.set(v.x);
    gsap.to(v, { x: onHand, duration: 1.1, ease: 'power3.out', onUpdate: () => readout.set(v.x) });
  }
  shownOnHand = onHand;
}

function stock() {
  const cost = avgCost();
  const all = balances();
  const byItem = totals(all);
  const q = filters.query.trim().toLowerCase();
  const rows = all
    .filter((r) => filters.yard === 'all' || r.loc.startsWith(`${filters.yard}:`))
    .filter((r) => !q || `${itemOf(r.item).name} ${itemOf(r.item).spec} ${itemOf(r.item).hsn} ${r.batch}`.toLowerCase().includes(q))
    .sort((a, b) => itemOf(a.item).name.localeCompare(itemOf(b.item).name) || a.batch.localeCompare(b.batch));
  const sum = rows.reduce((s, r) => s + r.qty, 0);

  if (!all.length) {
    view.innerHTML = emptyBlock('No stock yet.', state.items.length ? 'Stock appears here, by batch and yard, as soon as you record a receipt.' : 'Add the materials you trade, then record a receipt to bring stock in.', state.items.length ? ACTION.receipt : ACTION.addItem);
    return;
  }

  view.innerHTML = `
    <div class="toolbar">
      <div class="chips" role="group" aria-label="Yard">
        ${[['all', 'All yards'], ...YARDS.map((y) => [y.id, y.name])].map(([id, label]) => `<button class="chip" type="button" data-yard="${id}" aria-pressed="${filters.yard === id}">${label}</button>`).join('')}
      </div>
      <label class="search"><svg class="icon" aria-hidden="true"><use href="#i-search" /></svg><span class="visually-hidden">Search stock</span><input type="search" data-query placeholder="Item, HSN or heat number" value="${esc(filters.query)}" /></label>
    </div>
    <section class="panel" aria-label="Stock by batch">
      <div class="table-wrap is-cards">
        <table class="table">
          <thead><tr><th scope="col">Item</th><th scope="col">HSN</th><th scope="col">Batch</th><th scope="col">Yard</th><th scope="col" class="num">On hand (t)</th><th scope="col" class="num">Value</th><th scope="col">Status</th></tr></thead>
          <tbody>${rows.map((r) => `
            <tr>
              <th scope="row">${esc(itemOf(r.item).name)}<span class="sub">${esc(itemOf(r.item).spec)}</span></th>
              <td class="mono hsn">${esc(itemOf(r.item).hsn)}</td>
              <td class="mono">${esc(r.batch)}</td>
              <td>${yardName(r.loc)}</td>
              <td class="num mono">${t3(r.qty)}</td>
              <td class="num mono muted">${inr(r.qty * (cost[r.item] ?? 0))}</td>
              <td>${statusTag(statusOf(r.item, byItem))}</td>
            </tr>`).join('')}</tbody>
          <tfoot><tr><th scope="row" colspan="4">${rows.length} ${rows.length === 1 ? 'batch' : 'batches'}</th><td class="num mono">${t3(sum)}</td><td colspan="2"></td></tr></tfoot>
        </table>
        <ul class="cards">${rows.map((r) => `
          <li>
            <span class="card__title">${esc(itemLabel(itemOf(r.item)))}</span>
            <span class="card__meta">${esc(r.batch)} · ${yardName(r.loc)} · HSN ${esc(itemOf(r.item).hsn)}</span>
            <span class="card__end"><span>${t3(r.qty)} t</span>${statusTag(statusOf(r.item, byItem))}</span>
          </li>`).join('')}</ul>
        ${rows.length ? '' : '<p class="empty">No stock matches. Try another yard or search.</p>'}
      </div>
    </section>`;

  $$('[data-yard]', view).forEach((b) => b.addEventListener('click', () => {
    filters.yard = b.dataset.yard;
    render(false);
  }));
  const input = $('[data-query]', view);
  input.addEventListener('input', () => {
    filters.query = input.value;
    const pos = input.selectionStart;
    render(false);
    const again = $('[data-query]', view);
    again.focus();
    again.setSelectionRange(pos, pos);
  });
}

function movementTable(list, compact = false) {
  const route = (m) => {
    if (m.type === 'receipt') return `${esc(m.party ?? '')} → ${yardName(m.to)}`;
    if (m.type === 'transfer') return `${yardName(m.from)} → ${yardName(m.to)}`;
    return `${yardName(m.from)} → ${esc(m.party ?? '')}`;
  };
  const sign = (m) => (m.type === 'receipt' ? '+' : m.type === 'sale' ? '−' : '');
  return `
    <div class="table-wrap ${compact ? 'is-cards-sm' : 'is-cards'}">
      <table class="table">
        <thead><tr><th scope="col">When</th><th scope="col">Type</th>${compact ? '' : '<th scope="col">Document</th>'}<th scope="col">Item</th>${compact ? '' : '<th scope="col">Batch</th>'}<th scope="col" class="num">Qty (t)</th>${compact ? '' : '<th scope="col">Route</th><th scope="col">By</th>'}</tr></thead>
        <tbody>${list.map((m) => `
          <tr class="${m.id === lastNew ? 'is-new' : ''}">
            <td class="muted">${when(m.at)}</td>
            <td><span class="badge badge--${m.type}">${TYPE_LABEL[m.type]}</span></td>
            ${compact ? '' : `<td class="mono">${esc(m.no)}</td>`}
            <th scope="row">${esc(itemOf(m.item).name)}<span class="sub">${esc(itemOf(m.item).spec)}</span></th>
            ${compact ? '' : `<td class="mono">${esc(m.batch)}</td>`}
            <td class="num mono ${m.type === 'sale' ? 'qty-out' : 'qty-in'}">${sign(m)}${t3(m.qty)}</td>
            ${compact ? '' : `<td class="muted">${route(m)}</td><td class="muted">${esc(m.by)}</td>`}
          </tr>`).join('')}</tbody>
      </table>
      <ul class="cards">${list.map((m) => `
        <li class="${m.id === lastNew ? 'is-new' : ''}">
          <span class="card__title">${esc(itemLabel(itemOf(m.item)))}</span>
          <span class="card__meta">${when(m.at)} · ${esc(m.no)}</span>
          <span class="card__end"><span>${sign(m)}${t3(m.qty)} t</span><span class="badge badge--${m.type}">${TYPE_LABEL[m.type]}</span></span>
        </li>`).join('')}</ul>
    </div>`;
}

function ledgerView() {
  if (!state.movements.length) {
    view.innerHTML = emptyBlock('The ledger is empty.', 'Every receipt, transfer and sale is written here in order and never edited. Record your first movement to start it.', state.items.length ? ACTION.receipt : ACTION.addItem);
    return;
  }
  const list = [...state.movements].filter((m) => filters.type === 'all' || m.type === filters.type).sort((a, b) => b.at - a.at);
  view.innerHTML = `
    <div class="toolbar">
      <div class="chips" role="group" aria-label="Movement type">
        ${[['all', 'All'], ['receipt', 'Receipts'], ['transfer', 'Transfers'], ['sale', 'Sales']].map(([id, label]) => `<button class="chip" type="button" data-type="${id}" aria-pressed="${filters.type === id}">${label}</button>`).join('')}
      </div>
      <span class="muted">${list.length} ${list.length === 1 ? 'movement' : 'movements'} · newest first · never edited</span>
    </div>
    <section class="panel" aria-label="Movement ledger" data-ledger>${list.length ? movementTable(list) : '<p class="empty">No movements of this type yet.</p>'}</section>`;
  $$('[data-type]', view).forEach((b) => b.addEventListener('click', () => {
    filters.type = b.dataset.type;
    render(false);
  }));
}

function itemsView() {
  const byItem = totals(balances());
  const toolbar = `
    <div class="toolbar">
      <span class="muted">HSN on invoices: ${SETTINGS.hsnDigits} digits (company setting). Rates are confirmed by your chartered accountant.</span>
      <button class="btn btn--primary" type="button" data-add-item data-btn><span class="btn__fill"></span><span class="btn__label">Add item</span></button>
    </div>`;
  if (!state.items.length) {
    view.innerHTML = toolbar + emptyBlock('No items yet.', 'Add the materials you trade: TMT bars, coils, cathodes, scrap, or anything else under your own name. Each one carries its HSN code and GST rate.');
    return;
  }
  view.innerHTML = `${toolbar}
    <section class="panel" aria-label="Items">
      <div class="table-wrap is-cards">
        <table class="table">
          <thead><tr><th scope="col">Item</th><th scope="col">Group</th><th scope="col">HSN stored</th><th scope="col">On invoice</th><th scope="col" class="num">GST</th><th scope="col" class="num">Reorder (t)</th><th scope="col" class="num">On hand (t)</th></tr></thead>
          <tbody>${state.items.map((i) => `
            <tr class="${i.id === lastNew ? 'is-new' : ''}">
              <th scope="row">${esc(i.name)}<span class="sub">${esc(i.spec)}</span></th>
              <td class="muted">${esc(i.family)}</td>
              <td class="mono hsn">${esc(i.hsn) || '—'}</td>
              <td class="mono">${esc(i.hsn.slice(0, SETTINGS.hsnDigits)) || '—'}</td>
              <td class="num mono">${i.gst}%</td>
              <td class="num mono muted">${i.reorder ? t3(i.reorder) : '—'}</td>
              <td class="num mono">${t3(byItem[i.id] ?? 0)}</td>
            </tr>`).join('')}</tbody>
        </table>
        <ul class="cards">${state.items.map((i) => `
          <li class="${i.id === lastNew ? 'is-new' : ''}">
            <span class="card__title">${esc(itemLabel(i))}</span>
            <span class="card__meta">HSN ${esc(i.hsn) || 'not set'} · GST ${i.gst}% · ${esc(i.family)}</span>
            <span class="card__end"><span>${t3(byItem[i.id] ?? 0)} t</span></span>
          </li>`).join('')}</ul>
      </div>
    </section>`;
}

/* ---------- routing ---------- */
function current() {
  const name = location.hash.slice(1);
  return VIEWS[name] ? name : 'overview';
}

function render(animate = true) {
  const name = current();
  VIEWS[name]();
  $('[data-title]').textContent = TITLES[name];
  document.title = `${TITLES[name]} — Creston Store demo`;
  $$('[data-nav]').forEach((a) => (a.dataset.nav === name ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  if (animate && !reduced) {
    gsap.from(view.children, { y: 10, opacity: 0, duration: 0.35, ease: 'power2.out', stagger: 0.05, clearProps: 'all' });
  }
  guidePosition();
}

window.addEventListener('hashchange', () => {
  render();
  view.focus({ preventScroll: true });
  window.scrollTo(0, 0);
  guideEvent(`route:${current()}`);
});

/* ---------- sheets ---------- */
const phone = () => window.matchMedia('(max-width: 699px)').matches;

function slideIn(dialog) {
  if (reduced) return;
  gsap.fromTo(dialog, phone() ? { yPercent: 100 } : { xPercent: 100 }, { yPercent: 0, xPercent: 0, duration: 0.45, ease: 'expo.out' });
}

function slideOut(dialog) {
  if (reduced) return dialog.close();
  gsap.to(dialog, { ...(phone() ? { yPercent: 100 } : { xPercent: 100 }), duration: 0.25, ease: 'power2.in', onComplete: () => dialog.close() });
}

function wireSheet(dialog, closeSelector, close) {
  $$(closeSelector, dialog).forEach((b) => b.addEventListener('click', close));
  dialog.addEventListener('cancel', (e) => {
    e.preventDefault();
    close();
  });
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) close();
  });
}

/* ---------- record a movement ---------- */
const sheet = $('[data-sheet]');
const form = $('[data-form]');
const fields = $('[data-fields]', form);
const summary = $('[data-summary]', form);
const error = $('[data-error]', form);
const submitLabel = $('[data-submit-label]', form);
const submitButton = $('button[type="submit"]', form);
const SUBMIT = { receipt: 'Record receipt', transfer: 'Record transfer', sale: 'Record sale' };

const typeNow = () => form.elements.type.value;
const options = (list, selected) => list.map(([v, label]) => `<option value="${esc(v)}" ${v === selected ? 'selected' : ''}>${esc(label)}</option>`).join('');
const batchKey = (r) => `${r.item}|${r.batch}|${r.loc}`;
const yardOptions = () => YARDS.flatMap((y) => y.bays.map((b) => [`${y.id}:${b}`, `${y.name} · ${b}`]));

function buildFields() {
  const type = typeNow();
  const rows = balances().sort((a, b) => itemOf(a.item).name.localeCompare(itemOf(b.item).name));
  submitLabel.textContent = SUBMIT[type];
  submitButton.disabled = false;
  clearErrors();

  if (!state.items.length) {
    fields.innerHTML = emptyBlock('Add an item first.', 'A movement needs something to move. Add the material, then come back.', ACTION.addItem);
    submitButton.disabled = true;
    summary.innerHTML = '';
    applyGuided();
    return;
  }
  if (type !== 'receipt' && !rows.length) {
    fields.innerHTML = emptyBlock('Nothing in stock yet.', `There is nothing to ${type === 'sale' ? 'sell' : 'move'} until a receipt brings stock in.`, '<button class="btn btn--ghost" type="button" data-switch-receipt data-btn><span class="btn__fill"></span><span class="btn__label">Record a receipt instead</span></button>');
    submitButton.disabled = true;
    summary.innerHTML = '';
    applyGuided();
    return;
  }

  const batchField = `
    <div class="field" data-guided="batch">
      <label for="f-batch">Batch</label>
      <select id="f-batch" name="batch" required>${options(rows.map((r) => [batchKey(r), `${itemLabel(itemOf(r.item))} · ${r.batch} · ${yardName(r.loc)} · ${t3(r.qty)} t`]))}</select>
      <span class="field__hint" data-batch-hint></span>
    </div>`;
  const qtyField = `
    <div class="field" data-guided="qty">
      <label for="f-qty">Quantity (t)</label>
      <input id="f-qty" name="qty" type="number" inputmode="decimal" step="0.001" min="0.001" placeholder="0.000" required />
    </div>`;
  const rateField = (label) => `
    <div class="field">
      <label for="f-rate">${label}</label>
      <input id="f-rate" name="rate" type="number" inputmode="decimal" step="1" min="1" placeholder="₹ per tonne" required />
    </div>`;
  const newest = state.items[state.items.length - 1];

  if (type === 'receipt') {
    fields.innerHTML = `
      <div class="field">
        <label for="f-item">Item</label>
        <select id="f-item" name="itemId" required>${options(state.items.map((i) => [i.id, itemLabel(i)]), newest.id)}</select>
        <span class="field__hint" data-item-hint></span>
      </div>
      <div class="field__row">
        <div class="field" data-guided="heat"><label for="f-heat">Heat or batch no.</label><input id="f-heat" name="heat" required placeholder="H-24120" autocomplete="off" /></div>
        <div class="field"><label for="f-to">To</label><select id="f-to" name="to">${options(yardOptions())}</select></div>
      </div>
      <div class="field__row">${qtyField}${rateField('Cost (₹/t)')}</div>
      <div class="field"><label for="f-party">Supplier</label><input id="f-party" name="party" required placeholder="Mill or stockist" autocomplete="off" /></div>`;
  } else if (type === 'transfer') {
    fields.innerHTML = `${batchField}
      <div class="field__row">${qtyField}<div class="field"><label for="f-to">To</label><select id="f-to" name="to">${options(yardOptions(), 'B:Bay 1')}</select></div></div>`;
  } else {
    fields.innerHTML = `${batchField}
      <div class="field__row">${qtyField}${rateField('Rate (₹/t)')}</div>
      <div class="field"><label for="f-party">Customer</label><input id="f-party" name="party" required placeholder="Customer name" autocomplete="off" /></div>
      <div class="field"><label for="f-state">Place of supply</label><select id="f-state" name="state">${options(STATES.map((s) => [s, s]))}</select><span class="field__hint">Same state as ${COMPANY.name}: CGST + SGST. Another state: IGST.</span></div>`;
  }
  update();
  applyGuided();
}

function read() {
  const f = form.elements;
  const type = typeNow();
  const qty = Number(f.qty?.value || 0);
  const rate = Number(f.rate?.value || 0);
  let batch = null;
  if (f.batch) {
    const [it, b, loc] = f.batch.value.split('|');
    batch = balances().find((r) => r.item === it && r.batch === b && r.loc === loc) ?? null;
  }
  return { type, qty, rate, batch, f };
}

/* errors sit under the field they are about, and the field says so */
function clearErrors() {
  $$('[aria-invalid]', form).forEach((el) => {
    el.removeAttribute('aria-invalid');
    el.removeAttribute('aria-describedby');
  });
  $$('.field__error', form).forEach((el) => el.remove());
  error.textContent = '';
}

function fieldError(el, msg, focus = true) {
  if (!el) return msg;
  const note = document.createElement('p');
  note.className = 'field__error';
  note.setAttribute('role', 'alert');
  note.id = `${el.id}-error`;
  note.textContent = msg;
  el.closest('.field').append(note);
  el.setAttribute('aria-invalid', 'true');
  el.setAttribute('aria-describedby', note.id);
  if (focus) el.focus();
  return msg;
}

function update() {
  if (!form.elements.qty && !form.elements.itemId) return;
  const { type, qty, rate, batch, f } = read();
  clearErrors();
  const over = type !== 'receipt' && batch && qty > batch.qty + EPS;
  submitButton.disabled = Boolean(over);
  if (over) fieldError(f.qty, `Only ${t3(batch.qty)} t is free in batch ${batch.batch} at ${yardName(batch.loc)}.`, false);

  const itemHint = $('[data-item-hint]', form);
  if (itemHint && f.itemId) {
    const i = itemOf(f.itemId.value);
    itemHint.innerHTML = `HSN <b>${esc(i.hsn) || 'not set'}</b> · GST ${i.gst}%`;
  }
  const batchHint = $('[data-batch-hint]', form);
  if (batchHint && batch) batchHint.innerHTML = `HSN <b>${esc(itemOf(batch.item).hsn) || 'not set'}</b> · free in this batch: <b>${t3(batch.qty)} t</b>`;

  if (over) {
    summary.innerHTML = '';
  } else if (type === 'sale' && batch && qty > 0 && rate > 0) {
    const taxable = qty * rate;
    const gst = itemOf(batch.item).gst;
    const same = f.state.value === COMPANY.state;
    const tax = (taxable * gst) / 100;
    const total = taxable + tax;
    summary.innerHTML = `
      <dl class="tax">
        <div><dt>Taxable value</dt><dd>${inr(taxable)}</dd></div>
        ${same ? `<div><dt>CGST ${gst / 2}%</dt><dd>${inr(tax / 2)}</dd></div><div><dt>SGST ${gst / 2}%</dt><dd>${inr(tax / 2)}</dd></div>` : `<div><dt>IGST ${gst}%</dt><dd>${inr(tax)}</dd></div>`}
        <div class="tax__total"><dt>Invoice total</dt><dd>${inr(total)}</dd></div>
      </dl>
      <p class="tax__note">${total > SETTINGS.ewayThreshold ? `Above ${inr(SETTINGS.ewayThreshold)} (company setting), so this needs an e-way bill. In the full product it is generated from this sale.` : 'Below the e-way bill threshold set for this company.'}</p>`;
  } else if (type === 'receipt' && qty > 0 && rate > 0) {
    summary.innerHTML = `<dl class="tax"><div><dt>Value at cost</dt><dd>${inr(qty * rate)}</dd></div><div><dt>Stock after receipt</dt><dd>+${t3(qty)} t</dd></div></dl>`;
  } else if (type === 'transfer' && batch && qty > 0) {
    summary.innerHTML = `<dl class="tax"><div><dt>Moves</dt><dd>${t3(qty)} t</dd></div><div><dt>Stock on hand</dt><dd>unchanged</dd></div></dl>`;
  } else {
    summary.innerHTML = '';
  }
}

function validate() {
  const { type, qty, rate, batch, f } = read();
  const bad = (el, msg) => fieldError(el, msg);
  clearErrors();
  if (type === 'receipt' && !f.heat.value.trim()) return bad(f.heat, 'Add the heat or batch number from the mill certificate.');
  if (!(qty > 0)) return bad(f.qty, 'Enter a quantity above zero, in tonnes.');
  if (type !== 'transfer' && !(rate > 0)) return bad(f.rate, 'Enter the rate per tonne.');
  if (type !== 'receipt') {
    if (!batch) return bad(f.batch, 'Choose a batch.');
    if (qty > batch.qty + EPS) return bad(f.qty, `Only ${t3(batch.qty)} t is free in batch ${batch.batch} at ${yardName(batch.loc)}.`);
  }
  if (type === 'transfer' && f.to.value === batch.loc) return bad(f.to, 'Choose a different yard or bay to move it to.');
  if (type !== 'transfer' && !f.party.value.trim()) return bad(f.party, type === 'sale' ? 'Add the customer.' : 'Add the supplier.');
  return '';
}

function record() {
  const { type, qty, rate, batch, f } = read();
  const at = Date.now();
  const m = { id: `m-${at}`, no: nextNumber(state.movements, type, new Date(at)), type, at, qty, by: 'K. Shah' };
  if (type === 'receipt') Object.assign(m, { item: f.itemId.value, batch: f.heat.value.trim().toUpperCase(), from: null, to: f.to.value, rate, party: f.party.value.trim() });
  if (type === 'transfer') Object.assign(m, { item: batch.item, batch: batch.batch, from: batch.loc, to: f.to.value, rate: null, party: null });
  if (type === 'sale') Object.assign(m, { item: batch.item, batch: batch.batch, from: batch.loc, to: null, rate, party: f.party.value.trim(), partyState: f.state.value });
  state.movements.push(m);
  save();
  lastNew = m.id;
  return m;
}

function openSheet(type = 'receipt') {
  if (itemSheet.open) itemSheet.close();
  form.reset();
  form.elements.type.value = type;
  buildFields();
  sheet.showModal();
  slideIn(sheet);
  $('input[name="type"]:checked', form).focus();
  guideEvent('sheet-open');
}

const closeSheet = () => slideOut(sheet);
wireSheet(sheet, '[data-close]', closeSheet);
sheet.addEventListener('close', () => guideEvent('sheet-closed'));
$('[data-type-field]', form).addEventListener('change', buildFields);
form.addEventListener('input', update);
form.addEventListener('change', (e) => {
  if (e.target.name !== 'type') update();
});
form.addEventListener('click', (e) => {
  if (!e.target.closest('[data-switch-receipt]')) return;
  form.elements.type.value = 'receipt';
  buildFields();
});
form.addEventListener('submit', (e) => {
  e.preventDefault();
  if (submitButton.disabled) return;
  if (validate()) return; // shown, and announced, at the field
  const m = record();
  closeSheet();
  render(false);
  const signed = m.type === 'receipt' ? `+${t3(m.qty)} t` : m.type === 'sale' ? `−${t3(m.qty)} t` : `${t3(m.qty)} t moved`;
  toast(`${TYPE_LABEL[m.type]} <b>${esc(m.no)}</b> recorded · ${signed}`);
  guideEvent(`movement:${m.type}`);
});

/* ---------- add an item: a wide library, or any name you type ---------- */
const itemSheet = $('[data-item-sheet]');
const itemForm = $('[data-item-form]');
const picks = $('[data-picks]', itemForm);
let pickedFamily = 'Other';

$('[data-material-list]', itemForm).innerHTML = MATERIALS.flatMap((g) => g.items.map(([name]) => `<option value="${esc(name)}"></option>`)).join('');
picks.innerHTML = MATERIALS.map((g) => `
  <div class="picks__group">
    <p class="picks__title">${g.group}</p>
    <div class="picks__row">${g.items.map(([name]) => `<button class="pick" type="button" data-pick="${esc(name)}" aria-pressed="false">${esc(name)}</button>`).join('')}</div>
  </div>`).join('');

function applyMaterial(name, fromPick = false) {
  const f = itemForm.elements;
  const match = MATERIAL_INDEX[name.trim().toLowerCase()];
  $$('.pick', picks).forEach((p) => p.setAttribute('aria-pressed', String(Boolean(match) && p.dataset.pick === match.name)));
  if (!match) {
    pickedFamily = 'Other';
    return;
  }
  pickedFamily = match.family;
  if (fromPick) f.itemName.value = match.name;
  f.hsn.value = match.hsn;
  f.spec.placeholder = match.example;
  if (fromPick) f.spec.focus();
}

picks.addEventListener('click', (e) => {
  const b = e.target.closest('[data-pick]');
  if (b) applyMaterial(b.dataset.pick, true);
});
itemForm.elements.itemName.addEventListener('input', (e) => applyMaterial(e.target.value));

function openItemSheet() {
  if (sheet.open) sheet.close();
  itemForm.reset();
  itemForm.elements.gst.value = '18';
  itemForm.elements.spec.placeholder = 'Fe 500D, 12 mm';
  applyMaterial('');
  $$('.field__error', itemForm).forEach((n) => n.remove());
  itemSheet.showModal();
  slideIn(itemSheet);
  itemForm.elements.itemName.focus();
  applyGuided();
  guideEvent('item-sheet-open');
}

const closeItemSheet = () => slideOut(itemSheet);
wireSheet(itemSheet, '[data-item-close]', closeItemSheet);
itemSheet.addEventListener('close', () => guideEvent('item-sheet-closed'));

itemForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const f = itemForm.elements;
  $$('[aria-invalid]', itemForm).forEach((el) => el.removeAttribute('aria-invalid'));
  $$('.field__error', itemForm).forEach((n) => n.remove());
  const name = f.itemName.value.trim().replace(/\s+/g, ' ');
  const spec = f.spec.value.trim().replace(/\s+/g, ' ');
  const hsn = f.hsn.value.replace(/\s/g, '');
  const gst = Number(f.gst.value);
  if (!name) return fieldError(f.itemName, 'Give the material a name, from the list or your own.');
  if (hsn && !/^\d{4}(\d{2}){0,2}$/.test(hsn)) return fieldError(f.hsn, 'HSN codes are 4, 6 or 8 digits.');
  if (!(gst >= 0 && gst <= 40)) return fieldError(f.gst, 'Enter a GST rate between 0 and 40%.');
  if (state.items.some((i) => i.name.toLowerCase() === name.toLowerCase() && i.spec.toLowerCase() === spec.toLowerCase())) {
    return fieldError(f.spec, 'You already have this item. Change the grade or size to add another.');
  }
  const it = { id: `it-${Date.now()}`, name, spec, family: pickedFamily, hsn, gst, reorder: Number(f.reorder.value) || 0 };
  state.items.push(it);
  save();
  lastNew = it.id;
  closeItemSheet();
  render(false);
  toast(`Item added · <b>${esc(itemLabel(it))}</b>`);
  guideEvent('item-added');
});

/* open sheets from anywhere: rail, tabs, empty states, checklist */
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-add-item]')) return openItemSheet();
  const typed = e.target.closest('[data-record-type]');
  if (typed) return openSheet(typed.dataset.recordType);
  if (e.target.closest('[data-record]')) return openSheet('receipt');
  if (e.target.closest('[data-guide-start]')) return guideStart();
  if (e.target.closest('[data-guide-exit]')) return guideStop('skipped', true);
});

/* ---------- the guide: real screens, one action at a time ---------- */
const STEPS = [
  { target: 'nav:items', title: 'Start with what you trade', text: 'Open Items. This is your list of materials.', wait: 'route:items' },
  { target: '[data-add-item]', title: 'Add your first material', text: 'Tap Add item.', wait: 'item-sheet-open' },
  { sheet: itemSheet, guided: ['picks', 'name'], title: 'Pick it, or type your own', text: 'Choose a material below, or type any name you use. Add the grade or size, then save. The HSN code fills in, and you can change it.', wait: 'item-added' },
  { target: 'record', title: 'Now bring it in', text: 'Tap Record movement to receive it into a yard.', wait: 'sheet-open' },
  { sheet, guided: ['heat', 'qty'], title: 'Record the receipt', text: 'A receipt adds weight to a yard. Enter the heat number from the mill certificate, the quantity in tonnes, the cost per tonne and the supplier.', wait: 'movement:receipt' },
  { target: 'nav:overview', title: 'See it land', text: 'Open Overview.', wait: 'route:overview' },
  { target: '[data-onhand-box]', title: 'Stock on hand has moved', text: 'Every movement re-weighs your stock. Nobody types this number in.', next: 'Next' },
  { target: 'record', title: 'Sell some of it', text: 'Tap Record movement again.', wait: 'sheet-open' },
  { sheet, guided: ['type', 'qty'], title: 'Record a sale', text: 'Choose Sale, then the batch and quantity. GST splits by place of supply, and you can’t sell more than you hold.', wait: 'movement:sale' },
  { target: 'nav:movements', title: 'Read the ledger', text: 'Open Movements.', wait: 'route:movements' },
  { target: '[data-ledger]', title: 'Everything, in order', text: 'Newest first and never edited. A mistake is fixed with a new movement, so the history stays complete.', next: 'Finish' },
];
const GUIDED = { picks: '[data-picks]', name: '[data-guided="name"]', heat: '[data-guided="heat"]', qty: '[data-guided="qty"]', type: '[data-type-field]', batch: '[data-guided="batch"]' };

const guide = { on: false, i: 0, finished: false };
const coach = $('[data-coach]');
const ring = $('[data-coach-ring]');
const card = $('[data-coach-card]');
const nextButton = $('[data-coach-next]');

const visible = (el) => el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
function resolve(target) {
  if (!target) return null;
  const sel = target === 'record' ? '[data-record]' : target.startsWith('nav:') ? `[data-nav="${target.slice(4)}"]` : target;
  return $$(sel).find(visible) ?? null;
}

function clearGuided() {
  $$('.is-guided').forEach((el) => el.classList.remove('is-guided'));
  $$('[data-guide-slot]').forEach((slot) => {
    slot.hidden = true;
    slot.innerHTML = '';
  });
}

function applyGuided() {
  if (!guide.on || guide.finished) return;
  const step = STEPS[guide.i];
  if (!step?.sheet) return;
  (step.guided ?? []).forEach((key) => $(GUIDED[key], step.sheet)?.classList.add('is-guided'));
}

function remember(value) {
  try {
    localStorage.setItem(GUIDE_KEY, value);
  } catch {
    /* private mode */
  }
}

function guideStart() {
  if (sheet.open) sheet.close();
  if (itemSheet.open) itemSheet.close();
  guide.on = true;
  guide.finished = false;
  guide.i = 0;
  remember('active');
  showStep();
}

function guideStop(reason, announce = false) {
  guide.on = false;
  guide.finished = false;
  coach.hidden = true;
  clearGuided();
  remember(reason);
  if (announce) toast('Guide closed. Bring it back any time with the <b>?</b> button.');
}

function showStep() {
  clearGuided();
  const step = STEPS[guide.i];
  const progress = `${guide.i + 1} of ${STEPS.length}`;
  if (step.sheet) {
    coach.hidden = true;
    const slot = $('[data-guide-slot]', step.sheet);
    slot.innerHTML = `
      <div class="guide__head"><span class="guide__count">Guide · ${progress}</span><button class="coach__exit" type="button" data-guide-exit>Exit guide</button></div>
      <p class="guide__title">${step.title}</p>
      <p class="guide__text">${step.text}</p>`;
    slot.hidden = false;
    applyGuided();
    return;
  }
  // a step that waits for a view you are already on is already done
  if (step.wait?.startsWith('route:') && current() === step.wait.slice(6)) return advance();
  $('[data-coach-title]').textContent = step.title;
  $('[data-coach-text]').textContent = step.text;
  $('[data-coach-count]').textContent = progress;
  $('[data-coach-bar]').style.transform = `scaleX(${(guide.i + 1) / STEPS.length})`;
  $('.btn__label', nextButton).textContent = step.next ?? 'Next';
  nextButton.hidden = !step.next;
  $('.coach__exit', card).hidden = false;
  coach.hidden = false;
  resolve(step.target)?.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
  guidePosition();
  if (!reduced) gsap.fromTo(card, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.3, ease: 'power2.out' });
  if (step.next) nextButton.focus({ preventScroll: true });
}

function advance() {
  guide.i += 1;
  if (guide.i >= STEPS.length) return guideFinish();
  showStep();
}

function guideFinish() {
  clearGuided();
  guide.finished = true;
  remember('done');
  $('[data-coach-title]').textContent = 'That’s the basics.';
  $('[data-coach-text]').textContent = 'You added a material, received it, sold some and read the ledger. Keep going on your own: move stock between yards, add more materials under your own names, or start over with an empty store.';
  $('[data-coach-count]').textContent = '';
  $('[data-coach-bar]').style.transform = 'scaleX(1)';
  $('.btn__label', nextButton).textContent = 'Done';
  nextButton.hidden = false;
  $('.coach__exit', card).hidden = true;
  coach.hidden = false;
  guidePosition();
  nextButton.focus({ preventScroll: true });
}

nextButton.addEventListener('click', () => {
  if (guide.finished) return guideStop('done');
  advance();
});

function guideEvent(name) {
  if (!guide.on || guide.finished) return;
  const step = STEPS[guide.i];
  if (step.wait === name) return advance();
  // closed the sheet before finishing its step: go back to the button that opens it
  if ((name === 'sheet-closed' && step.sheet === sheet) || (name === 'item-sheet-closed' && step.sheet === itemSheet)) {
    guide.i -= 1;
    showStep();
  }
}

function guidePosition() {
  if (!coach || coach.hidden) return;
  const step = STEPS[guide.i];
  const el = guide.finished ? null : resolve(step?.target);
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const cw = card.offsetWidth;
  const ch = card.offsetHeight;
  const m = 16;
  const clampX = (x) => Math.min(Math.max(m, x), vw - cw - m);
  const clampY = (y) => Math.min(Math.max(m, y), vh - ch - m);
  if (!el) {
    ring.hidden = true;
    card.style.left = `${clampX((vw - cw) / 2)}px`;
    card.style.top = `${clampY((vh - ch) / 2)}px`;
    return;
  }
  const r = el.getBoundingClientRect();
  const pad = 6;
  ring.hidden = false;
  Object.assign(ring.style, { left: `${r.left - pad}px`, top: `${r.top - pad}px`, width: `${r.width + pad * 2}px`, height: `${r.height + pad * 2}px` });
  let x;
  let y;
  if (r.right + m + cw <= vw && r.width < vw / 2) {
    x = r.right + m + pad;
    y = clampY(r.top + r.height / 2 - ch / 2);
  } else if (r.bottom + m + ch <= vh) {
    x = clampX(r.left);
    y = r.bottom + m + pad;
  } else if (r.top - m - ch >= 0) {
    x = clampX(r.left + r.width / 2 - cw / 2);
    y = r.top - m - ch - pad;
  } else {
    x = vw - cw - m;
    y = vh - ch - m;
  }
  card.style.left = `${clampX(x)}px`;
  card.style.top = `${clampY(y)}px`;
}

window.addEventListener('resize', guidePosition);
window.addEventListener('scroll', guidePosition, { passive: true });

/* ---------- welcome ---------- */
const welcome = $('[data-welcome]');
$('[data-welcome-start]', welcome).addEventListener('click', () => {
  welcome.close();
  guideStart();
});
$('[data-welcome-skip]', welcome).addEventListener('click', () => {
  welcome.close();
  remember('skipped');
});
welcome.addEventListener('cancel', () => remember('skipped'));

function maybeWelcome() {
  let seen = null;
  try {
    seen = localStorage.getItem(GUIDE_KEY);
  } catch {
    /* private mode */
  }
  if (seen === 'active') return guideStart(); // resume after a reload
  if (seen || state.items.length || state.movements.length) return;
  welcome.showModal();
  if (!reduced) gsap.from($('.welcome__body', welcome).children, { y: 12, opacity: 0, duration: 0.5, ease: 'expo.out', stagger: 0.06 });
}

/* ---------- toast ---------- */
function toast(html) {
  const el = $('[data-toast]');
  el.innerHTML = html;
  if (reduced) {
    el.style.visibility = 'visible';
    el.style.transform = 'translate(-50%, 0)';
    setTimeout(() => (el.style.visibility = 'hidden'), 4000);
    return;
  }
  gsap.killTweensOf(el);
  gsap.timeline()
    .set(el, { visibility: 'visible' })
    .fromTo(el, { yPercent: 140 }, { yPercent: 0, duration: 0.45, ease: 'expo.out' })
    .to(el, { yPercent: 160, duration: 0.3, ease: 'power2.in', delay: 3.6 })
    .set(el, { visibility: 'hidden' });
}

/* ---------- theme and start over ---------- */
// not [data-theme]: <html data-theme> would match first and every click would toggle
const themeButton = $('[data-theme-button]');
const paintTheme = () => {
  const light = document.documentElement.dataset.theme === 'light';
  themeButton.setAttribute('aria-label', light ? 'Switch to dark theme' : 'Switch to light theme');
  $('meta[name="theme-color"]').content = light ? '#f6f6f4' : '#050506';
};
themeButton.addEventListener('click', () => {
  const root = document.documentElement;
  const next = root.dataset.theme === 'light' ? 'dark' : 'light';
  if (next === 'light') root.dataset.theme = 'light';
  else delete root.dataset.theme;
  try {
    localStorage.setItem('creston-theme', next);
  } catch {
    /* private mode */
  }
  paintTheme();
});
paintTheme();

$('[data-reset]').addEventListener('click', () => {
  if (!window.confirm('Start over with an empty store? Everything you entered in this demo will be removed.')) return;
  state = { items: [], movements: [] };
  lastNew = null;
  shownOnHand = 0;
  save();
  guideStop('reset');
  location.hash = '#overview';
  render();
  toast('Empty store. Add your first item to begin.');
});

initButtons();
initPageLinks();
document.fonts.ready.then(() => {
  render();
  maybeWelcome();
});
