// render.js: every piece of HTML the site builds from a deal. Templates
// only: state and event wiring live in main.js.

import { checkedLabel, esc, money } from './format.js';
import { VERDICTS, dealScore, discountPct, savings } from './scoring.js';

// Small original line icons, one per category, drawn as inline SVG.
const ICON_PATHS = {
  tvs: '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M9 21h6"/>',
  audio: '<path d="M4 15v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="4" height="7" rx="2"/><rect x="17" y="14" width="4" height="7" rx="2"/>',
  computers: '<rect x="4" y="5" width="16" height="10" rx="2"/><path d="M2 19h20"/>',
  'phones-tablets': '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>',
  gaming: '<rect x="2" y="8" width="20" height="9" rx="4.5"/><path d="M7 11v3M5.5 12.5h3"/><circle cx="16" cy="11.5" r="0.5"/><circle cx="18" cy="14" r="0.5"/>',
  'smart-home': '<path d="M4 11l8-7 8 7"/><path d="M6 9.5V20h12V9.5"/><circle cx="12" cy="14" r="2"/>',
};

export function categoryIcon(category) {
  const paths = ICON_PATHS[category] ?? ICON_PATHS.tvs;
  return `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
}

export function verdictPill(deal) {
  const verdict = VERDICTS[deal.verdict];
  return `<span class="pill pill-${deal.verdict}" title="${esc(verdict.hint)}">${esc(verdict.label)}</span>`;
}

function priceRow(deal) {
  return `<p class="price-row">
    <span class="price">${money(deal.price)}</span>
    <span class="was">${money(deal.was)}</span>
    <span class="off">-${discountPct(deal)}%</span>
  </p>`;
}

function scoreBadge(deal) {
  return `<span class="score" title="Deal Score: discount, dollars saved and verdict combined">Score ${dealScore(deal)}</span>`;
}

/** One deal as a grid card. */
export function dealCard(deal) {
  return `<article class="card">
    <header class="card-top">
      <span class="card-icon">${categoryIcon(deal.category)}</span>
      <span class="store">${esc(deal.store)}</span>
      ${scoreBadge(deal)}
    </header>
    <h3 class="card-name"><a href="#/deal/${esc(deal.id)}">${esc(deal.name)}</a></h3>
    <p class="card-blurb">${esc(deal.blurb)}</p>
    ${priceRow(deal)}
    <p class="card-save">You save ${money(savings(deal))} ${verdictPill(deal)}</p>
    <p class="card-checked">Checked ${esc(checkedLabel(deal.checkedAt))}<br>Price read at: ${esc(deal.source)}</p>
    <footer class="card-actions">
      <a class="btn btn-buy" href="${esc(deal.url)}" target="_blank" rel="noopener">View at ${esc(deal.store)}</a>
      <a class="btn btn-ghost" href="#/deal/${esc(deal.id)}">Why this verdict?</a>
    </footer>
  </article>`;
}

/** A wider card for the top-scored deals on the front page. */
export function featuredCard(deal, rank) {
  return `<article class="card card-featured">
    <header class="card-top">
      <span class="rank">#${rank}</span>
      <span class="store">${esc(deal.store)}</span>
      ${scoreBadge(deal)}
    </header>
    <h3 class="card-name"><a href="#/deal/${esc(deal.id)}">${esc(deal.name)}</a></h3>
    ${priceRow(deal)}
    <p class="card-save">You save ${money(savings(deal))} ${verdictPill(deal)}</p>
    <p class="card-checked">Checked ${esc(checkedLabel(deal.checkedAt))} · ${esc(deal.source)}</p>
    <footer class="card-actions">
      <a class="btn btn-buy" href="${esc(deal.url)}" target="_blank" rel="noopener">View at ${esc(deal.store)}</a>
      <a class="btn btn-ghost" href="#/deal/${esc(deal.id)}">Why this verdict?</a>
    </footer>
  </article>`;
}

/** The full-page view of one deal, with its evidence and price maths. */
export function detailView(deal) {
  const verdict = VERDICTS[deal.verdict];
  return `<article class="detail">
    <p class="detail-crumb"><a href="#/">&larr; All deals</a></p>
    <header class="detail-head">
      <span class="card-icon">${categoryIcon(deal.category)}</span>
      <div>
        <h2>${esc(deal.name)}</h2>
        <p class="detail-meta">${esc(deal.brand)} · Sold by ${esc(deal.store)} ${scoreBadge(deal)} ${verdictPill(deal)}</p>
      </div>
    </header>
    ${priceRow(deal)}
    <dl class="detail-facts">
      <div><dt>Sale price</dt><dd>${money(deal.price)}</dd></div>
      <div><dt>Usual price</dt><dd>${money(deal.was)}</dd></div>
      <div><dt>Discount</dt><dd>-${discountPct(deal)}% (${money(savings(deal))} saved)</dd></div>
      <div><dt>Verdict</dt><dd>${esc(verdict.label)} — ${esc(verdict.hint.toLowerCase())}</dd></div>
      <div><dt>Price checked</dt><dd>${esc(checkedLabel(deal.checkedAt))}</dd></div>
      <div><dt>Price read at</dt><dd>${esc(deal.source)}</dd></div>
    </dl>
    <h3>Why this verdict?</h3>
    <p class="detail-evidence">${esc(deal.evidence)}</p>
    <p><a class="btn btn-buy" href="${esc(deal.url)}" target="_blank" rel="noopener">See it at ${esc(deal.store)}</a></p>
    <p class="detail-note">Prices move fast on Black Friday weekend. The price above is the one
    we read at the time shown; the store's page is the final word at checkout.</p>
  </article>`;
}

/** The empty state when a filter combination matches nothing. */
export function emptyState() {
  return `<div class="empty">
    <h3>No deals match that combination</h3>
    <p>Try a lower discount threshold, or clear the search. Every deal on
    DealSift was checked by hand, so the list is short on purpose.</p>
  </div>`;
}
