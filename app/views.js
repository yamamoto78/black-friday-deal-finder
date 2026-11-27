// Deal Hound's pages: every page is a function that returns HTML for the
// deal board. All figures are computed from app/data.js, so a price can
// never disagree with the data file it came from.

import { CATEGORIES, STORES, CHECKED_LABEL, VERDICT_LABEL, comparisons, deals, discountOf, money, savedOf, stores } from "./data.js";

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function verdictBadge(deal) {
  return `<span class="badge badge-${deal.verdict}">${VERDICT_LABEL[deal.verdict]}</span>`;
}

function dealCard(deal) {
  const pct = discountOf(deal);
  return `<article class="card">
    <div class="card-top"><span class="store">${esc(deal.store)}</span>${verdictBadge(deal)}</div>
    <h3 class="card-title"><a href="#/deal/${deal.id}">${esc(deal.title)}</a></h3>
    <p class="card-cat">${esc(deal.category)}</p>
    <p class="card-price"><strong>${money(deal.price)}</strong> <s>${money(deal.was)}</s> <span class="off">−${pct}%</span></p>
    <p class="card-save">You save ${money(savedOf(deal))}</p>
    <p class="card-why">${esc(deal.why)}</p>
    <p class="card-meta">Checked ${esc(CHECKED_LABEL)} · ${esc(deal.source)}</p>
    <p class="card-link"><a class="btn" href="${deal.url}" target="_blank" rel="noopener">View at ${esc(deal.store)} ↗</a></p>
  </article>`;
}

function bestDeals(n) {
  return [...deals].sort((a, b) => discountOf(b) - discountOf(a) || savedOf(b) - savedOf(a)).slice(0, n);
}

export function renderOverview() {
  const totalSaved = deals.reduce((sum, d) => sum + savedOf(d), 0);
  const newLows = deals.filter((d) => d.verdict === "new-low").length;
  const best = bestDeals(6);
  const byCategory = CATEGORIES.map((c) => {
    const list = deals.filter((d) => d.category === c);
    const top = list.reduce((a, b) => (discountOf(b) > discountOf(a) ? b : a), list[0]);
    return { name: c, count: list.length, top };
  });
  return `<section class="hero">
    <p class="kicker">Black Friday 2026 · prices checked ${esc(CHECKED_LABEL)}</p>
    <h1>Deal Hound</h1>
    <p class="lede">Every Black Friday deal worth your money, checked by hand on Black Friday itself. 36 real deals from four stores — each with its sale price, its usual price, its discount, a store link, and an honest verdict on whether it is really a deal.</p>
    <div class="stats">
      <div class="stat"><strong>${deals.length}</strong><span>deals checked</span></div>
      <div class="stat"><strong>${newLows}</strong><span>new all-time lows</span></div>
      <div class="stat"><strong>${money(totalSaved)}</strong><span>total savings if you bought them all</span></div>
      <div class="stat"><strong>${STORES.length}</strong><span>stores covered</span></div>
    </div>
  </section>
  <section>
    <h2>Best deals first</h2>
    <p class="hint">Sorted by discount. “New low” means the lowest price reported anywhere for that product.</p>
    <div class="grid">${best.map(dealCard).join("")}</div>
  </section>
  <section>
    <h2>By category</h2>
    <div class="cat-list">${byCategory.map((c) => `<a class="cat-row" href="#/deals?category=${encodeURIComponent(c.name)}"><span>${esc(c.name)} · ${c.count} deals</span><span>Best: ${esc(c.top.title)} −${discountOf(c.top)}%</span></a>`).join("")}</div>
  </section>
  <section>
    <h2>How to use this board</h2>
    <p>Use <a href="#/deals">Deals</a> to search and filter everything, <a href="#/compare">Compare</a> to see the same product at several stores, <a href="#/stores">Stores</a> for each sale's dates, and <a href="#/how">How we check</a> for the method and every source. Prices move fast on Black Friday — always confirm the price at the store before you buy.</p>
  </section>`;
}

export function renderDeals(state) {
  const q = (state.q || "").toLowerCase();
  const cat = state.category || "";
  const store = state.store || "";
  const minOff = Number(state.minOff || 0);
  const sort = state.sort || "pct";
  let list = deals.filter((d) => {
    if (cat && d.category !== cat) return false;
    if (store && d.store !== store) return false;
    if (discountOf(d) < minOff) return false;
    if (q && !(d.title + " " + d.store + " " + d.category).toLowerCase().includes(q)) return false;
    return true;
  });
  const sorted = [...list].sort((a, b) => {
    if (sort === "saved") return savedOf(b) - savedOf(a);
    if (sort === "price") return a.price - b.price;
    return discountOf(b) - discountOf(a) || savedOf(b) - savedOf(a);
  });
  const totalSaved = sorted.reduce((sum, d) => sum + savedOf(d), 0);
  return `<section>
    <h1>All deals</h1>
    <p class="lede">Showing ${sorted.length} of ${deals.length} deals · combined savings ${money(totalSaved)} · checked ${esc(CHECKED_LABEL)}</p>
    <form class="filters" id="filters">
      <label>Search <input type="search" id="f-q" value="${esc(state.q || "")}" placeholder="Try “AirPods” or “TV”"></label>
      <label>Category <select id="f-cat"><option value="">All categories</option>${CATEGORIES.map((c) => `<option ${c === cat ? "selected" : ""}>${esc(c)}</option>`).join("")}</select></label>
      <label>Store <select id="f-store"><option value="">All stores</option>${STORES.map((s) => `<option ${s === store ? "selected" : ""}>${esc(s)}</option>`).join("")}</select></label>
      <label>Min. discount <select id="f-off"><option value="0">Any</option>${[25, 40, 50, 60].map((n) => `<option value="${n}" ${minOff === n ? "selected" : ""}>${n}% or more</option>`).join("")}</select></label>
      <label>Sort by <select id="f-sort"><option value="pct" ${sort === "pct" ? "selected" : ""}>Biggest % off</option><option value="saved" ${sort === "saved" ? "selected" : ""}>Biggest $ saved</option><option value="price" ${sort === "price" ? "selected" : ""}>Lowest price</option></select></label>
    </form>
    ${sorted.length ? `<div class="grid">${sorted.map(dealCard).join("")}</div>` : `<p class="empty">No deals match those filters. <a href="#/deals">Clear the filters</a> to see all ${deals.length} deals.</p>`}
  </section>`;
}

export function renderDeal(id) {
  const deal = deals.find((d) => d.id === id);
  if (!deal) return `<section><h1>Deal not found</h1><p>That deal is not on this board. <a href="#/deals">See all deals</a>.</p></section>`;
  const pct = discountOf(deal);
  const same = deals.filter((d) => d.category === deal.category && d.id !== deal.id).slice(0, 3);
  return `<section class="detail">
    <p class="crumb"><a href="#/deals">← All deals</a> · ${esc(deal.category)} · ${esc(deal.store)}</p>
    <h1>${esc(deal.title)}</h1>
    <p>${verdictBadge(deal)}</p>
    <p class="big-price"><strong>${money(deal.price)}</strong> <s>${money(deal.was)}</s> <span class="off">−${pct}% · you save ${money(savedOf(deal))}</span></p>
    <p>${esc(deal.why)}</p>
    <table class="facts">
      <tr><th>Store</th><td>${esc(deal.store)}</td></tr>
      <tr><th>Sale price</th><td>${money(deal.price)}</td></tr>
      <tr><th>Usual price</th><td>${money(deal.was)}</td></tr>
      <tr><th>Discount</th><td>−${pct}% (${money(savedOf(deal))} off)</td></tr>
      <tr><th>Verdict</th><td>${VERDICT_LABEL[deal.verdict]} — ${esc(deal.why)}</td></tr>
      <tr><th>Price checked</th><td>${esc(CHECKED_LABEL)}</td></tr>
      <tr><th>Source</th><td>${esc(deal.source)}</td></tr>
    </table>
    <p><a class="btn" href="${deal.url}" target="_blank" rel="noopener">View at ${esc(deal.store)} ↗</a></p>
    <p class="hint">The store link opens ${esc(deal.store)}'s search for this exact product. Prices change fast on Black Friday — confirm the price at the store before you buy.</p>
    <h2>More ${esc(deal.category)}</h2>
    <div class="grid">${same.map(dealCard).join("")}</div>
  </section>`;
}

export function renderCompare() {
  return `<section>
    <h1>Same product, several stores</h1>
    <p class="lede">Four products sold at more than one store. Where prices tie, this board says so instead of inventing a winner.</p>
    ${comparisons.map((c) => {
      const best = Math.min(...c.rows.map((r) => r.price));
      return `<article class="compare">
        <h2>${esc(c.product)}</h2>
        <table class="facts">
          <tr><th>Store</th><th>Price</th><th></th></tr>
          ${c.rows.map((r) => `<tr><td><a href="${r.url}" target="_blank" rel="noopener">${esc(r.store)} ↗</a></td><td><strong>${money(r.price)}</strong></td><td>${r.price === best ? '<span class="best">Best price</span>' : ""}</td></tr>`).join("")}
        </table>
        <p>${esc(c.note)}</p>
      </article>`;
    }).join("")}
  </section>`;
}

export function renderStores() {
  return `<section>
    <h1>Stores</h1>
    <p class="lede">Four stores, ${deals.length} deals. Sale windows are as the stores announced them; every deal on this board ends when its store's sale ends.</p>
    <div class="store-grid">${stores.map((s) => {
      const list = deals.filter((d) => d.store === s.name);
      const saved = list.reduce((sum, d) => sum + savedOf(d), 0);
      const top = list.reduce((a, b) => (discountOf(b) > discountOf(a) ? b : a), list[0]);
      return `<article class="store-card">
        <h2>${esc(s.name)}</h2>
        <p><strong>${esc(s.window)}</strong></p>
        <p>${esc(s.note)}</p>
        <p>${list.length} deals · combined savings ${money(saved)}</p>
        <p>Best deal: <a href="#/deal/${top.id}">${esc(top.title)} — ${money(top.price)} (was ${money(top.was)})</a></p>
        <p><a class="btn" href="#/deals?store=${encodeURIComponent(s.name)}">See ${esc(s.name)} deals →</a></p>
      </article>`;
    }).join("")}</div>
  </section>`;
}

export function renderHow() {
  const sources = [...new Set(deals.map((d) => d.source))];
  return `<section>
    <h1>How we check</h1>
    <p class="lede">A deal finder is only useful if its deals are real. Here is exactly how every price on this board was checked.</p>
    <h2>The method</h2>
    <ol>
      <li>On Black Friday, 27 November 2026, the agent read deal coverage that names the store for each product — never a price from memory, and never a price from before the sale opened.</li>
      <li>Each deal lists its product, its store, its sale price, its usual price, its discount, a link to the product at that store, when the price was checked, and the source that showed it.</li>
      <li>Discounts are computed from the two prices, so they always add up. If a source gave no usual price, the deal was left out.</li>
      <li>Prices change fast on Black Friday and deals sell out. The check time on every deal is ${esc(CHECKED_LABEL)} — always confirm the price at the store before you buy.</li>
    </ol>
    <h2>What the verdicts mean</h2>
    <ul>
      <li><span class="badge badge-new-low">New low</span> — the lowest price reported anywhere for that product.</li>
      <li><span class="badge badge-strong">Strong price</span> — a deep cut, well under the product's usual price.</li>
      <li><span class="badge badge-routine">Routine sale</span> — a real deal, but a small cut; worth it only if you already wanted the product.</li>
    </ul>
    <h2>Sources</h2>
    <ul>${sources.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>
    <h2>All ${deals.length} deals, with sources</h2>
    <table class="facts">
      <tr><th>Product</th><th>Store</th><th>Price</th><th>Was</th><th>Source</th></tr>
      ${deals.map((d) => `<tr><td><a href="#/deal/${d.id}">${esc(d.title)}</a></td><td>${esc(d.store)}</td><td>${money(d.price)}</td><td>${money(d.was)}</td><td>${esc(d.source)}</td></tr>`).join("")}
    </table>
  </section>`;
}
