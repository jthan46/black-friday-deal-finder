// main.js: wires the toolbar, the category chips and the hash router to
// the renderers. Routes: "#/" is the finder (with optional filter params,
// e.g. "#/?discount=40"), "#/deal/<id>" is one deal's evidence page.

import { CATEGORIES, DEALS, SITE, STORES } from './data.js';
import { EMPTY_FILTER, applyFilters, filterFromParams, paramsFromFilter } from './filters.js';
import { dealScore } from './scoring.js';
import { dealCard, detailView, emptyState, featuredCard } from './render.js';

const els = {
  stats: document.getElementById('site-stats'),
  featured: document.getElementById('featured'),
  grid: document.getElementById('grid'),
  empty: document.getElementById('empty'),
  count: document.getElementById('result-count'),
  chips: document.getElementById('category-chips'),
  home: document.getElementById('home-view'),
  detail: document.getElementById('detail-view'),
  q: document.getElementById('f-q'),
  store: document.getElementById('f-store'),
  discount: document.getElementById('f-discount'),
  sort: document.getElementById('f-sort'),
  lows: document.getElementById('f-lows'),
};

let filter = { ...EMPTY_FILTER };
let syncing = false; // true while we set the toolbar from the URL

function fillStats() {
  const stores = new Set(DEALS.map((d) => d.store)).size;
  els.stats.textContent =
    `${DEALS.length} deals · ${stores} stores · ${SITE.checkedLabel}`;
}

function fillStoreOptions() {
  els.store.innerHTML =
    '<option value="all">All stores</option>' +
    STORES.map((s) => `<option value="${s}">${s}</option>`).join('');
}

function fillChips() {
  const chip = (id, label) =>
    `<button type="button" class="chip" data-category="${id}" aria-pressed="${filter.category === id}">${label}</button>`;
  els.chips.innerHTML =
    chip('all', 'All categories') +
    CATEGORIES.map((c) => chip(c.id, c.label)).join('');
}

function fillFeatured() {
  const top = [...DEALS].sort((a, b) => dealScore(b) - dealScore(a)).slice(0, 3);
  els.featured.innerHTML = top.map((deal, i) => featuredCard(deal, i + 1)).join('');
}

function syncToolbar() {
  syncing = true;
  els.q.value = filter.q;
  els.store.value = filter.store;
  els.discount.value = String(filter.discount);
  els.sort.value = filter.sort;
  els.lows.checked = filter.lowsOnly;
  fillChips();
  syncing = false;
}

function renderGrid() {
  const shown = applyFilters(DEALS, filter);
  els.grid.innerHTML = shown.map(dealCard).join('');
  els.empty.innerHTML = shown.length === 0 ? emptyState() : '';
  els.count.textContent =
    shown.length === DEALS.length
      ? `Showing all ${shown.length} checked deals`
      : `Showing ${shown.length} of ${DEALS.length} checked deals`;
}

function pushHash() {
  const params = paramsFromFilter(filter);
  const text = params.toString();
  const target = text ? `#/?${text}` : '#/';
  if (location.hash !== target) history.replaceState(null, '', target);
}

function readToolbar() {
  if (syncing) return;
  filter = {
    q: els.q.value,
    category: filter.category,
    store: els.store.value,
    discount: Number(els.discount.value),
    sort: els.sort.value,
    lowsOnly: els.lows.checked,
  };
  pushHash();
  renderGrid();
}

function showHome(params) {
  filter = filterFromParams(params);
  els.detail.hidden = true;
  els.home.hidden = false;
  syncToolbar();
  renderGrid();
}

function showDetail(id) {
  const deal = DEALS.find((d) => d.id === id);
  if (!deal) {
    showHome(new URLSearchParams());
    return;
  }
  els.home.hidden = true;
  els.detail.hidden = false;
  els.detail.innerHTML = detailView(deal);
  window.scrollTo(0, 0);
}

function route() {
  const hash = location.hash || '#/';
  const [path, query] = hash.slice(1).split('?');
  const params = new URLSearchParams(query ?? '');
  if (path.startsWith('/deal/')) showDetail(path.slice('/deal/'.length));
  else showHome(params);
}

els.q.addEventListener('input', readToolbar);
els.store.addEventListener('change', readToolbar);
els.discount.addEventListener('change', readToolbar);
els.sort.addEventListener('change', readToolbar);
els.lows.addEventListener('change', readToolbar);
els.chips.addEventListener('click', (event) => {
  const button = event.target.closest('[data-category]');
  if (!button) return;
  filter = { ...filter, category: button.dataset.category };
  pushHash();
  syncToolbar();
  renderGrid();
});
document.getElementById('toolbar').addEventListener('submit', (event) => event.preventDefault());
window.addEventListener('hashchange', route);

fillStats();
fillStoreOptions();
fillFeatured();
route();
