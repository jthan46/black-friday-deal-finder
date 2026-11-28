// scoring.js: the arithmetic behind every number DealSift shows, plus the
// Deal Score that sorts the front page. The verdict on each deal is an
// editorial call recorded in data.js; the score is computed from the
// prices and that verdict, so the ranking is reproducible from the data.

// How much each verdict moves a score. A padded list price costs a deal
// real points, which is the point of showing it.
const VERDICT_WEIGHT = {
  'new-low': 18,
  strong: 10,
  decent: 2,
  routine: -8,
  inflated: -18,
};

export const VERDICTS = {
  'new-low': { label: 'New low', hint: 'Lowest price this has sold for' },
  strong: { label: 'Strong deal', hint: 'Well below its usual sale price' },
  decent: { label: 'Decent price', hint: 'Fair, helped by what is bundled' },
  routine: { label: 'Routine sale', hint: 'This price comes around often' },
  inflated: { label: 'Inflated list', hint: 'The "was" price is padded' },
};

/** Whole percent off: price 228, was 398 -> 43. */
export function discountPct(deal) {
  if (!(deal.was > deal.price)) return 0;
  return Math.round((1 - deal.price / deal.was) * 100);
}

/** Dollars saved against the usual price. */
export function savings(deal) {
  return Math.max(0, deal.was - deal.price);
}

/**
 * Deal Score, 1-99. Mostly the discount, corrected by the verdict and by
 * how much money actually stays in a shopper's pocket: 60% off a $20
 * stick should not outrank 40% off a television.
 */
export function dealScore(deal) {
  const pct = discountPct(deal);
  const savedBonus = Math.min(12, savings(deal) / 40);
  const raw = pct * 0.9 + savedBonus + (VERDICT_WEIGHT[deal.verdict] ?? 0);
  return Math.max(1, Math.min(99, Math.round(raw)));
}

/** Deals grouped by product name across stores, cheapest first. */
export function compareGroups(deals) {
  const byName = new Map();
  for (const deal of deals) {
    const key = deal.name.toLowerCase();
    if (!byName.has(key)) byName.set(key, []);
    byName.get(key).push(deal);
  }
  return [...byName.values()]
    .filter((group) => group.length > 1)
    .map((group) => [...group].sort((a, b) => a.price - b.price));
}
