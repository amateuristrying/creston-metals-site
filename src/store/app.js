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
import { COMPANY, ITEMS, YARDS, STATES, SETTINGS, seedMovements, nextNumber } from './demo-data.js';

devCapture(gsap);

const $ = (s, scope = document) => scope.querySelector(s);
const $$ = (s, scope = document) => [...scope.querySelectorAll(s)];
// ?still (dev only) renders what reduced-motion visitors see: every element in its final state
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches || (import.meta.env.DEV && new URLSearchParams(location.search).has('still'));
const KEY = 'creston-store-demo-v1';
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
const item = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
const yardName = (loc) => {
  const [y, bay] = loc.split(':');
  return `${YARDS.find((x) => x.id === y)?.name ?? y} · ${bay}`;
};
const TYPE_LABEL = { receipt: 'Receipt', transfer: 'Transfer', sale: 'Sale', adjust: 'Adjustment' };

/* ---------- state: the ledger is the only thing stored ---------- */
let movements = load();
let lastNew = null;
let shownOnHand = 0;
const filters = { yard: 'all', query: '', type: 'all' };

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (Array.isArray(saved) && saved.length) return saved;
  } catch {
    /* corrupt or private mode: start from the sample */
  }
  return seedMovements();
}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(movements));
  } catch {
    /* private mode: the session still works */
  }
}

/* stock on hand, by batch and place, as the sum of every movement */
function balances() {
  const map = new Map();
  const add = (m, loc, q) => {
    const key = `${m.item}|${m.batch}|${loc}`;
    const row = map.get(key) ?? { item: m.item, batch: m.batch, loc, qty: 0 };
    row.qty += q;
    map.set(key, row);
  };
  [...movements].sort((a, b) => a.at - b.at).forEach((m) => {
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
  movements.filter((m) => m.type === 'receipt').forEach((m) => {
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
  if (q < item[id].reorder) return 'low';
  return 'ok';
}

const STATUS_TEXT = { ok: 'In stock', low: 'Below reorder', out: 'Out of stock' };
const statusTag = (s) => `<span class="status status--${s}">${STATUS_TEXT[s]}</span>`;

/* ---------- views ---------- */
const view = $('#view');
const VIEWS = { overview, stock, movements: ledgerView, items: itemsView };
const TITLES = { overview: 'Overview', stock: 'Stock', movements: 'Movements', items: 'Items' };

function overview() {
  const rows = balances();
  const cost = avgCost();
  const byItem = totals(rows);
  const onHand = rows.reduce((s, r) => s + r.qty, 0);
  const value = rows.reduce((s, r) => s + r.qty * (cost[r.item] ?? 0), 0);
  const flagged = ITEMS.filter((i) => statusOf(i.id, byItem) !== 'ok').sort((a, b) => (byItem[a.id] ?? 0) / a.reorder - (byItem[b.id] ?? 0) / b.reorder);
  const today = movements.filter((m) => new Date(m.at).toDateString() === new Date().toDateString()).length;
  const latest = [...movements].sort((a, b) => b.at - a.at).slice(0, 6);
  const yards = YARDS.map((y) => {
    const inYard = rows.filter((r) => r.loc.startsWith(`${y.id}:`));
    return { y, qty: inYard.reduce((s, r) => s + r.qty, 0), value: inYard.reduce((s, r) => s + r.qty * (cost[r.item] ?? 0), 0), batches: inYard.length };
  });

  view.innerHTML = `
    <div class="view__grid">
      <div class="strip">
        <div class="readout readout--compact" role="img" aria-label="Stock on hand: ${t3(onHand)} tonnes">
          <div class="readout__bar"><span>On hand · all yards</span><span class="readout__state is-stable"><span class="readout__lamp"></span><span>Live</span></span></div>
          <div class="readout__body"><div class="readout__figure" data-onhand aria-hidden="true"></div><span class="readout__unit" aria-hidden="true">t</span></div>
          <div class="readout__foot readout__foot--split">
            ${yards.map((x) => `<span>${x.y.name} <b>${t3(x.qty)}</b></span>`).join('')}
            <span title="${inr(value)} at weighted average cost">Value <b>${inrShort(value)}</b></span>
            <span>Today <b>${today}</b> ${today === 1 ? 'movement' : 'movements'}</span>
          </div>
        </div>
      </div>

      <div class="split">
        <section class="panel" aria-labelledby="attn-title">
          <header class="panel__head"><h2 class="panel__title" id="attn-title">Needs attention${flagged.length ? ` <span class="panel__count">${flagged.length} below reorder</span>` : ''}</h2><a class="panel__link" href="#stock">All stock</a></header>
          <div class="panel__body">
            ${flagged.length ? `<ul class="attn">${flagged.map((i) => `
              <li>
                <span class="attn__name">${esc(i.name)} <span class="muted">${esc(i.spec)}</span></span>
                <span class="attn__meta">${statusTag(statusOf(i.id, byItem))} · reorder at ${t3(i.reorder)} t</span>
                <span class="attn__qty">${t3(byItem[i.id] ?? 0)} t</span>
              </li>`).join('')}</ul>` : '<p class="empty">Every item is above its reorder level.</p>'}
          </div>
        </section>

        <section class="panel" aria-labelledby="latest-title">
          <header class="panel__head"><h2 class="panel__title" id="latest-title">Latest movements</h2><a class="panel__link" href="#movements">Open the ledger</a></header>
          ${movementTable(latest, true)}
        </section>
      </div>

      <section class="panel" aria-labelledby="yards-title">
        <header class="panel__head"><h2 class="panel__title" id="yards-title">By yard</h2></header>
        <div class="table-wrap">
          <table class="table">
            <thead><tr><th scope="col">Yard</th><th scope="col" class="num">On hand (t)</th><th scope="col" class="num">Value</th><th scope="col" class="num">Batches</th></tr></thead>
            <tbody>${yards.map((x) => `<tr><th scope="row">${x.y.name}</th><td class="num mono">${t3(x.qty)}</td><td class="num mono">${inr(x.value)}</td><td class="num mono">${x.batches}</td></tr>`).join('')}</tbody>
          </table>
        </div>
      </section>
    </div>`;

  const readout = createReadout($('[data-onhand]', view));
  if (reduced) readout.set(onHand);
  else {
    const v = { x: shownOnHand };
    readout.set(v.x);
    gsap.to(v, { x: onHand, duration: shownOnHand ? 0.9 : 1.4, ease: 'power3.out', onUpdate: () => readout.set(v.x) });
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
    .filter((r) => !q || `${item[r.item].name} ${item[r.item].spec} ${item[r.item].hsn} ${r.batch}`.toLowerCase().includes(q))
    .sort((a, b) => item[a.item].name.localeCompare(item[b.item].name) || a.batch.localeCompare(b.batch));
  const sum = rows.reduce((s, r) => s + r.qty, 0);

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
              <th scope="row">${esc(item[r.item].name)}<span class="sub">${esc(item[r.item].spec)}</span></th>
              <td class="mono hsn">${item[r.item].hsn}</td>
              <td class="mono">${esc(r.batch)}</td>
              <td>${yardName(r.loc)}</td>
              <td class="num mono">${t3(r.qty)}</td>
              <td class="num mono muted">${inr(r.qty * (cost[r.item] ?? 0))}</td>
              <td>${statusTag(statusOf(r.item, byItem))}</td>
            </tr>`).join('')}</tbody>
          <tfoot><tr><th scope="row" colspan="4">${rows.length} batches</th><td class="num mono">${t3(sum)}</td><td colspan="2"></td></tr></tfoot>
        </table>
        <ul class="cards">${rows.map((r) => `
          <li>
            <span class="card__title">${esc(item[r.item].name)} ${esc(item[r.item].spec)}</span>
            <span class="card__meta">${esc(r.batch)} · ${yardName(r.loc)} · HSN ${item[r.item].hsn}</span>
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
            <th scope="row">${esc(item[m.item].name)}<span class="sub">${esc(item[m.item].spec)}</span></th>
            ${compact ? '' : `<td class="mono">${esc(m.batch)}</td>`}
            <td class="num mono ${m.type === 'sale' ? 'qty-out' : 'qty-in'}">${sign(m)}${t3(m.qty)}</td>
            ${compact ? '' : `<td class="muted">${route(m)}</td><td class="muted">${esc(m.by)}</td>`}
          </tr>`).join('')}</tbody>
      </table>
      <ul class="cards">${list.map((m) => `
        <li class="${m.id === lastNew ? 'is-new' : ''}">
          <span class="card__title">${esc(item[m.item].name)} ${esc(item[m.item].spec)}</span>
          <span class="card__meta">${when(m.at)} · ${esc(m.no)}</span>
          <span class="card__end"><span>${sign(m)}${t3(m.qty)} t</span><span class="badge badge--${m.type}">${TYPE_LABEL[m.type]}</span></span>
        </li>`).join('')}</ul>
    </div>`;
}

function ledgerView() {
  const list = [...movements].filter((m) => filters.type === 'all' || m.type === filters.type).sort((a, b) => b.at - a.at);
  view.innerHTML = `
    <div class="toolbar">
      <div class="chips" role="group" aria-label="Movement type">
        ${[['all', 'All'], ['receipt', 'Receipts'], ['transfer', 'Transfers'], ['sale', 'Sales']].map(([id, label]) => `<button class="chip" type="button" data-type="${id}" aria-pressed="${filters.type === id}">${label}</button>`).join('')}
      </div>
      <span class="muted">${list.length} movements · newest first · never edited</span>
    </div>
    <section class="panel" aria-label="Movement ledger">${movementTable(list)}</section>`;
  $$('[data-type]', view).forEach((b) => b.addEventListener('click', () => {
    filters.type = b.dataset.type;
    render(false);
  }));
}

function itemsView() {
  const byItem = totals(balances());
  view.innerHTML = `
    <div class="toolbar"><span class="muted">HSN on invoices: ${SETTINGS.hsnDigits} digits (company setting). GST rates are confirmed by the company's chartered accountant.</span></div>
    <section class="panel" aria-label="Items">
      <div class="table-wrap is-cards">
        <table class="table">
          <thead><tr><th scope="col">Item</th><th scope="col">Family</th><th scope="col">HSN stored</th><th scope="col">On invoice</th><th scope="col" class="num">GST</th><th scope="col" class="num">Reorder (t)</th><th scope="col" class="num">On hand (t)</th><th scope="col">Also counted as</th></tr></thead>
          <tbody>${ITEMS.map((i) => `
            <tr>
              <th scope="row">${esc(i.name)}<span class="sub">${esc(i.spec)}</span></th>
              <td class="muted">${i.family}</td>
              <td class="mono hsn">${i.hsn}</td>
              <td class="mono">${i.hsn.slice(0, SETTINGS.hsnDigits)}</td>
              <td class="num mono">${i.gst}%</td>
              <td class="num mono muted">${t3(i.reorder)}</td>
              <td class="num mono">${t3(byItem[i.id] ?? 0)}</td>
              <td class="muted">${esc(i.piece)}</td>
            </tr>`).join('')}</tbody>
        </table>
        <ul class="cards">${ITEMS.map((i) => `
          <li>
            <span class="card__title">${esc(i.name)} ${esc(i.spec)}</span>
            <span class="card__meta">HSN ${i.hsn} · GST ${i.gst}% · ${esc(i.piece)}</span>
            <span class="card__end"><span>${t3(byItem[i.id] ?? 0)} t</span>${statusTag(statusOf(i.id, byItem))}</span>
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
}

window.addEventListener('hashchange', () => {
  render();
  view.focus({ preventScroll: true });
  window.scrollTo(0, 0);
});

/* ---------- record a movement ---------- */
const sheet = $('[data-sheet]');
const form = $('[data-form]');
const fields = $('[data-fields]', form);
const summary = $('[data-summary]', form);
const error = $('[data-error]', form);
const submitLabel = $('[data-submit-label]', form);
const SUBMIT = { receipt: 'Record receipt', transfer: 'Record transfer', sale: 'Record sale' };

const typeNow = () => form.elements.type.value;
const options = (list, selected) => list.map(([v, label]) => `<option value="${esc(v)}" ${v === selected ? 'selected' : ''}>${esc(label)}</option>`).join('');
const batchKey = (r) => `${r.item}|${r.batch}|${r.loc}`;
const yardOptions = () => YARDS.flatMap((y) => y.bays.map((b) => [`${y.id}:${b}`, `${y.name} · ${b}`]));

function buildFields() {
  const type = typeNow();
  const rows = balances().sort((a, b) => item[a.item].name.localeCompare(item[b.item].name));
  const batchField = `
    <div class="field">
      <label for="f-batch">Batch</label>
      <select id="f-batch" name="batch" required>${options(rows.map((r) => [batchKey(r), `${item[r.item].name} ${item[r.item].spec} · ${r.batch} · ${yardName(r.loc)} · ${t3(r.qty)} t`]))}</select>
      <span class="field__hint" data-batch-hint></span>
    </div>`;
  const qtyField = `
    <div class="field">
      <label for="f-qty">Quantity (t)</label>
      <input id="f-qty" name="qty" type="number" inputmode="decimal" step="0.001" min="0.001" placeholder="0.000" required />
    </div>`;
  const rateField = (label) => `
    <div class="field">
      <label for="f-rate">${label}</label>
      <input id="f-rate" name="rate" type="number" inputmode="decimal" step="1" min="1" placeholder="₹ per tonne" required />
    </div>`;

  if (type === 'receipt') {
    fields.innerHTML = `
      <div class="field">
        <label for="f-item">Item</label>
        <select id="f-item" name="itemId" required>${options(ITEMS.map((i) => [i.id, `${i.name} ${i.spec}`]))}</select>
        <span class="field__hint" data-item-hint></span>
      </div>
      <div class="field__row">
        <div class="field"><label for="f-heat">Heat number</label><input id="f-heat" name="heat" required placeholder="H-24120" autocomplete="off" /></div>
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
  submitLabel.textContent = SUBMIT[type];
  error.textContent = '';
  update();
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

const submitButton = $('button[type="submit"]', form);

function update() {
  const { type, qty, rate, batch, f } = read();
  clearErrors();
  const over = type !== 'receipt' && batch && qty > batch.qty + EPS;
  submitButton.disabled = Boolean(over);
  if (over) {
    fieldError(f.qty, `Only ${t3(batch.qty)} t is free in batch ${batch.batch} at ${yardName(batch.loc)}.`, false);
    summary.innerHTML = '';
  }
  const itemHint = $('[data-item-hint]', form);
  if (itemHint) {
    const i = item[f.itemId.value];
    itemHint.innerHTML = `HSN <b>${i.hsn}</b> · GST ${i.gst}% · ${esc(i.piece)}`;
  }
  const batchHint = $('[data-batch-hint]', form);
  if (batchHint && batch) batchHint.innerHTML = `HSN <b>${item[batch.item].hsn}</b> · free in this batch: <b>${t3(batch.qty)} t</b>`;

  if (over) {
    /* nothing to preview until the quantity fits */
  } else if (type === 'sale' && batch && qty > 0 && rate > 0) {
    const taxable = qty * rate;
    const gst = item[batch.item].gst;
    const same = f.state.value === COMPANY.state;
    const tax = (taxable * gst) / 100;
    const total = taxable + tax;
    summary.innerHTML = `
      <dl class="tax">
        <div><dt>Taxable value</dt><dd>${inr(taxable)}</dd></div>
        ${same ? `<div><dt>CGST ${gst / 2}%</dt><dd>${inr(tax / 2)}</dd></div><div><dt>SGST ${gst / 2}%</dt><dd>${inr(tax / 2)}</dd></div>` : `<div><dt>IGST ${gst}%</dt><dd>${inr(tax)}</dd></div>`}
        <div class="tax__total"><dt>Invoice total</dt><dd>${inr(total)}</dd></div>
      </dl>
      <p class="tax__note">${total > SETTINGS.ewayThreshold ? `Needs an e-way bill: value above ${inr(SETTINGS.ewayThreshold)} (company setting). It is drafted from this sale.` : 'Below the e-way bill threshold set for this company.'}</p>`;
  } else if (type === 'receipt' && qty > 0 && rate > 0) {
    summary.innerHTML = `<dl class="tax"><div><dt>Value at cost</dt><dd>${inr(qty * rate)}</dd></div><div><dt>Stock after receipt</dt><dd>+${t3(qty)} t</dd></div></dl>`;
  } else if (type === 'transfer' && batch && qty > 0) {
    summary.innerHTML = `<dl class="tax"><div><dt>Moves</dt><dd>${t3(qty)} t</dd></div><div><dt>Stock on hand</dt><dd>unchanged</dd></div></dl>`;
  } else {
    summary.innerHTML = '';
  }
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

function validate() {
  const { type, qty, rate, batch, f } = read();
  const bad = (el, msg) => fieldError(el, msg);
  clearErrors();
  if (type === 'receipt' && !f.heat.value.trim()) return bad(f.heat, 'Add the heat number from the mill certificate.');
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
  const m = { id: `m-${at}`, no: nextNumber(movements, type, new Date(at)), type, at, qty, by: 'K. Shah' };
  if (type === 'receipt') Object.assign(m, { item: f.itemId.value, batch: f.heat.value.trim().toUpperCase(), from: null, to: f.to.value, rate, party: f.party.value.trim() });
  if (type === 'transfer') Object.assign(m, { item: batch.item, batch: batch.batch, from: batch.loc, to: f.to.value, rate: null, party: null });
  if (type === 'sale') Object.assign(m, { item: batch.item, batch: batch.batch, from: batch.loc, to: null, rate, party: f.party.value.trim(), partyState: f.state.value });
  movements.push(m);
  save();
  lastNew = m.id;
  return m;
}

function openSheet() {
  form.reset();
  buildFields();
  sheet.showModal();
  // start on the first decision, not the close button
  $('input[name="type"]:checked', form).focus();
  if (!reduced) {
    const phone = window.matchMedia('(max-width: 699px)').matches;
    gsap.fromTo(sheet, phone ? { yPercent: 100 } : { xPercent: 100 }, { yPercent: 0, xPercent: 0, duration: 0.45, ease: 'expo.out' });
  }
}

function closeSheet() {
  if (reduced) return sheet.close();
  const phone = window.matchMedia('(max-width: 699px)').matches;
  gsap.to(sheet, { ...(phone ? { yPercent: 100 } : { xPercent: 100 }), duration: 0.25, ease: 'power2.in', onComplete: () => sheet.close() });
}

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

$$('[data-record]').forEach((b) => b.addEventListener('click', openSheet));
$$('[data-close]', form).forEach((b) => b.addEventListener('click', closeSheet));
sheet.addEventListener('cancel', (e) => {
  e.preventDefault();
  closeSheet();
});
sheet.addEventListener('click', (e) => {
  if (e.target === sheet) closeSheet();
});
$('[data-type-field]', form).addEventListener('change', buildFields);
form.addEventListener('input', update);
form.addEventListener('change', (e) => {
  if (e.target.name !== 'type') update();
});
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const problem = validate();
  if (problem) return; // shown, and announced, at the field
  const m = record();
  closeSheet();
  render(false);
  const signed = m.type === 'receipt' ? `+${t3(m.qty)} t` : m.type === 'sale' ? `−${t3(m.qty)} t` : `${t3(m.qty)} t moved`;
  toast(`${TYPE_LABEL[m.type]} <b>${esc(m.no)}</b> recorded · ${signed}`);
});

/* ---------- theme and reset ---------- */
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
  if (!window.confirm('Reset to the sample data? Movements you recorded in this demo will be removed.')) return;
  movements = seedMovements();
  lastNew = null;
  save();
  render();
  toast('Sample data restored');
});

initButtons();
initPageLinks();
document.fonts.ready.then(() => render());
