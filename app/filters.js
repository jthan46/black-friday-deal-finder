// filters.js: search, filter and sort state for the deal grid. Pure
// functions over the deal list, so the same code drives the toolbar, the
// shareable hash URLs (e.g. #/?discount=40) and the screenshot views.

import { dealScore, discountPct, savings } from './scoring.js';

export const SORTS = {
  score: { label: 'Top scored', by: (a, b) => dealScore(b) - dealScore(a) || discountPct(b) - discountPct(a) },
  pct: { label: 'Biggest % off', by: (a, b) => discountPct(b) - discountPct(a) || savings(b) - savings(a) },
  saved: { label: 'Biggest $ saved', by: (a, b) => savings(b) - savings(a) || discountPct(b) - discountPct(a) },
  'price-asc': { label: 'Price: low to high', by: (a, b) => a.price - b.price },
  'price-desc': { label: 'Price: high to low', by: (a, b) => b.price - a.price },
};

export const DISCOUNT_STEPS = [0, 20, 40, 50, 60];

export const EMPTY_FILTER = {
  q: '',
  category: 'all',
  store: 'all',
  discount: 0,
  sort: 'score',
  lowsOnly: false,
};

/** Apply a filter object to the deal list; returns a new sorted array. */
export function applyFilters(deals, filter) {
  const q = filter.q.trim().toLowerCase();
  const out = deals.filter((deal) => {
    if (filter.category !== 'all' && deal.category !== filter.category) return false;
    if (filter.store !== 'all' && deal.store !== filter.store) return false;
    if (discountPct(deal) < filter.discount) return false;
    if (filter.lowsOnly && deal.verdict !== 'new-low') return false;
    if (q) {
      const haystack = `${deal.name} ${deal.brand} ${deal.store}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
  const sort = SORTS[filter.sort] ?? SORTS.score;
  return out.sort(sort.by);
}

/** Read a filter from URL hash params ("#/?q=sony&discount=40"). */
export function filterFromParams(params) {
  const filter = { ...EMPTY_FILTER };
  const q = params.get('q');
  if (q) filter.q = q;
  const category = params.get('category');
  if (category) filter.category = category;
  const store = params.get('store');
  if (store) filter.store = store;
  const discount = Number(params.get('discount'));
  if (DISCOUNT_STEPS.includes(discount)) filter.discount = discount;
  const sort = params.get('sort');
  if (sort && sort in SORTS) filter.sort = sort;
  if (params.get('lows') === '1') filter.lowsOnly = true;
  return filter;
}

/** Write a filter back to hash params, omitting the defaults. */
export function paramsFromFilter(filter) {
  const params = new URLSearchParams();
  if (filter.q) params.set('q', filter.q);
  if (filter.category !== 'all') params.set('category', filter.category);
  if (filter.store !== 'all') params.set('store', filter.store);
  if (filter.discount > 0) params.set('discount', String(filter.discount));
  if (filter.sort !== 'score') params.set('sort', filter.sort);
  if (filter.lowsOnly) params.set('lows', '1');
  return params;
}
