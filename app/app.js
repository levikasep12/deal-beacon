// Deal Beacon — Black Friday 2026. List, search, filter, sort and deal pages.
// All data comes from deals.js, a file of this site. Nothing is fetched.

import { CHECKED_LABEL, DEALS, SOURCES } from "./deals.js";

const view = document.getElementById("view");
document.getElementById("checked-label").textContent = CHECKED_LABEL;

const CATEGORIES = [...new Set(DEALS.map((d) => d.category))].sort();
const STORES = [...new Set(DEALS.map((d) => d.store))].sort();

const state = {
  query: "",
  category: "All",
  store: "All",
  minOff: 0,
  sort: "off-desc",
};

function pct(deal) {
  return Math.round((1 - deal.sale / deal.usual) * 100);
}
function saved(deal) {
  return deal.usual - deal.sale;
}
function money(n) {
  return "$" + n.toFixed(2).replace(/\.00$/, "");
}
function verdictClass(verdict) {
  if (verdict === "ALL-TIME LOW") return "low";
  if (verdict === "STRONG DEAL") return "strong";
  if (verdict === "RARE CUT") return "rare";
  return "good";
}
function esc(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function filteredDeals() {
  const q = state.query.trim().toLowerCase();
  let list = DEALS.filter((d) => {
    if (state.category !== "All" && d.category !== state.category) return false;
    if (state.store !== "All" && d.store !== state.store) return false;
    if (pct(d) < state.minOff) return false;
    if (q && !(d.name + " " + d.store + " " + d.category).toLowerCase().includes(q)) return false;
    return true;
  });
  const by = {
    "off-desc": (a, b) => pct(b) - pct(a) || saved(b) - saved(a),
    "saved-desc": (a, b) => saved(b) - saved(a) || pct(b) - pct(a),
    "price-asc": (a, b) => a.sale - b.sale,
    "price-desc": (a, b) => b.sale - a.sale,
  };
  return list.sort(by[state.sort] || by["off-desc"]);
}

function cardHtml(d) {
  const src = SOURCES[d.source];
  return `<article class="card">
    <span class="verdict ${verdictClass(d.verdict)}">${esc(d.verdict)}</span>
    <h2><a href="#/deal/${esc(d.id)}">${esc(d.name)}</a></h2>
    <div class="meta">${esc(d.store)} · ${esc(d.category)}</div>
    <div class="price-row">
      <span class="sale">${money(d.sale)}</span>
      <span class="usual">${money(d.usual)}</span>
      <span class="off">${pct(d)}% off · save ${money(saved(d))}</span>
    </div>
    <p class="note">${esc(d.note)}</p>
    <p class="checked">Checked ${esc(CHECKED_LABEL)} · source: ${esc(src.name)}</p>
    <a class="store-link" href="${esc(d.url)}" target="_blank" rel="noopener">See it at ${esc(d.store)} ↗</a>
  </article>`;
}

function renderList() {
  const list = filteredDeals();
  const avgOff = Math.round(DEALS.reduce((s, d) => s + pct(d), 0) / DEALS.length);
  const best = DEALS.reduce((a, b) => (pct(b) > pct(a) ? b : a), DEALS[0]);
  const totalSaved = DEALS.reduce((s, d) => s + saved(d), 0);
  view.innerHTML = `
    <section class="stats" aria-label="Deal summary">
      <div class="stat"><b>${DEALS.length}</b><span>verified deals</span></div>
      <div class="stat"><b>${avgOff}%</b><span>average discount</span></div>
      <div class="stat"><b>${money(totalSaved)}</b><span>total savings if you bought one of each</span></div>
      <div class="stat"><b>${pct(best)}% off</b><span>deepest cut: ${esc(best.name)}</span></div>
    </section>
    <section class="controls" aria-label="Find a deal">
      <input type="search" id="q" placeholder="Search deals — try “airpods”, “tv”, “laptop”…" value="${esc(state.query)}" aria-label="Search deals">
      <div class="row">
        <label>Store
          <select id="store">${["All", ...STORES].map((s) => `<option${s === state.store ? " selected" : ""}>${esc(s)}</option>`).join("")}</select>
        </label>
        <label>Min. discount
          <select id="minoff">
            ${[0, 20, 30, 40, 50].map((n) => `<option value="${n}"${n === state.minOff ? " selected" : ""}>${n === 0 ? "Any" : n + "% or more"}</option>`).join("")}
          </select>
        </label>
        <label>Sort by
          <select id="sort">
            <option value="off-desc"${state.sort === "off-desc" ? " selected" : ""}>Biggest % off</option>
            <option value="saved-desc"${state.sort === "saved-desc" ? " selected" : ""}>Biggest $ saving</option>
            <option value="price-asc"${state.sort === "price-asc" ? " selected" : ""}>Lowest price</option>
            <option value="price-desc"${state.sort === "price-desc" ? " selected" : ""}>Highest price</option>
          </select>
        </label>
      </div>
      <div class="chips" role="group" aria-label="Category">
        ${["All", ...CATEGORIES].map((c) => `<button class="chip" data-cat="${esc(c)}" aria-pressed="${c === state.category}">${esc(c)}</button>`).join("")}
      </div>
    </section>
    <p class="count-line">${list.length} of ${DEALS.length} deals · prices checked ${esc(CHECKED_LABEL)}</p>
    ${list.length ? `<div class="grid">${list.map(cardHtml).join("")}</div>` : `<div class="empty"><p>No deals match those filters.</p><p><a href="#/">Clear the filters</a></p></div>`}
  `;

  document.getElementById("q").addEventListener("input", (e) => {
    state.query = e.target.value;
    refreshListOnly();
  });
  document.getElementById("store").addEventListener("change", (e) => {
    state.store = e.target.value;
    renderList();
  });
  document.getElementById("minoff").addEventListener("change", (e) => {
    state.minOff = Number(e.target.value);
    renderList();
  });
  document.getElementById("sort").addEventListener("change", (e) => {
    state.sort = e.target.value;
    renderList();
  });
  view.querySelectorAll(".chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      state.category = chip.dataset.cat;
      renderList();
    });
  });
}

function refreshListOnly() {
  const list = filteredDeals();
  const count = view.querySelector(".count-line");
  if (count) count.textContent = `${list.length} of ${DEALS.length} deals · prices checked ${CHECKED_LABEL}`;
  const grid = view.querySelector(".grid");
  const empty = view.querySelector(".empty");
  if (list.length) {
    if (empty) empty.remove();
    if (grid) grid.innerHTML = list.map(cardHtml).join("");
    else renderList();
  } else {
    if (grid) grid.remove();
    if (!empty) {
      const div = document.createElement("div");
      div.className = "empty";
      div.innerHTML = `<p>No deals match those filters.</p><p><a href="#/">Clear the filters</a></p>`;
      view.appendChild(div);
    }
  }
}

function renderDeal(id) {
  const d = DEALS.find((x) => x.id === id);
  if (!d) {
    view.innerHTML = `<div class="empty"><p>That deal is not on this page.</p><p><a href="#/">Back to all deals</a></p></div>`;
    return;
  }
  const src = SOURCES[d.source];
  const sameStore = DEALS.filter((x) => x.store === d.store && x.id !== d.id).slice(0, 4);
  const sameCat = DEALS.filter((x) => x.category === d.category && x.id !== d.id).slice(0, 4);
  view.innerHTML = `
    <article class="detail">
      <a class="back" href="#/">← All deals</a>
      <span class="verdict ${verdictClass(d.verdict)}">${esc(d.verdict)}</span>
      <h1>${esc(d.name)}</h1>
      <div class="meta">${esc(d.store)} · ${esc(d.category)}</div>
      <div class="price-row">
        <span class="sale">${money(d.sale)}</span>
        <span class="usual">${money(d.usual)}</span>
        <span class="off">${pct(d)}% off · save ${money(saved(d))}</span>
      </div>
      <p>${esc(d.note)}</p>
      <dl>
        <dt>Store</dt><dd>${esc(d.store)}</dd>
        <dt>Sale price</dt><dd>${money(d.sale)}</dd>
        <dt>Usual price</dt><dd>${money(d.usual)}</dd>
        <dt>Discount</dt><dd>${pct(d)}% — you save ${money(saved(d))}</dd>
        <dt>Verdict</dt><dd><strong>${esc(d.verdict)}</strong> — ${esc(verdictWhy(d.verdict))}</dd>
        <dt>Checked</dt><dd>${esc(CHECKED_LABEL)}</dd>
        <dt>Price source</dt><dd><a href="${esc(src.url)}" target="_blank" rel="noopener">${esc(src.name)}</a></dd>
      </dl>
      <p class="evidence">How this was checked: the agent that built this page read the price at the named store or in the named deals source on 27 November 2026 and recorded the sale price, the usual price and the source above. The store link opens the store's own listing for this exact product — check the price at checkout before you buy, because Black Friday prices move during the day.</p>
      <p><a class="store-link" href="${esc(d.url)}" target="_blank" rel="noopener">See it at ${esc(d.store)} ↗</a></p>
      ${sameCat.length ? `<h2>More ${esc(d.category)} deals</h2><div class="grid">${sameCat.map(cardHtml).join("")}</div>` : ""}
      ${sameStore.length ? `<h2>More at ${esc(d.store)}</h2><div class="grid">${sameStore.map(cardHtml).join("")}</div>` : ""}
    </article>
  `;
}

function verdictWhy(v) {
  if (v === "ALL-TIME LOW") return "the source says this product has never sold for less.";
  if (v === "STRONG DEAL") return "40% off or more, or $500+ saved — a genuinely deep cut.";
  if (v === "RARE CUT") return "a small cut, but on a product that almost never discounts.";
  return "a solid cut of 10–40% off the usual price.";
}

function renderAbout() {
  view.innerHTML = `
    <article class="detail about">
      <a class="back" href="#/">← All deals</a>
      <h1>How we check a deal</h1>
      <p>Deal Beacon lists only deals its builder actually checked. On 27 November 2026 the agent that built this page read each price at the named store, or in a deals source that names the store, and wrote down the sale price, the usual price, the source and the time. Nothing on this page is a guess, a placeholder or a copied listing.</p>
      <h2>What each deal shows</h2>
      <ul>
        <li><strong>Product and store</strong> — the exact product, at the exact store.</li>
        <li><strong>Sale price and usual price</strong> — both as the source showed them; the discount is computed from the two, never typed in by hand.</li>
        <li><strong>Store link</strong> — opens the store's own listing for that product.</li>
        <li><strong>Checked time</strong> — when the price was read: ${esc(CHECKED_LABEL)}.</li>
        <li><strong>Source</strong> — the deals page or article the price came from, linked on each deal page.</li>
        <li><strong>Verdict</strong> — whether it is really a deal: all-time low, strong deal, good price, or a rare cut on a product that almost never discounts.</li>
      </ul>
      <h2>What we do not do</h2>
      <ul>
        <li>We never list a price no store or source showed.</li>
        <li>We never call a routine sale a bargain: a 10% cut on a product that is 10% off every month is labelled as what it is.</li>
        <li>We never copy another site's design, text or images. This page is our own work.</li>
      </ul>
      <h2>Sources used for this page</h2>
      <ul>
        ${Object.values(SOURCES).map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.name)}</a></li>`).join("")}
      </ul>
      <p>All prices checked ${esc(CHECKED_LABEL)}. Prices move during Black Friday — always check the price at checkout.</p>
    </article>
  `;
}

function route() {
  const hash = location.hash || "#/";
  const dealMatch = hash.match(/^#\/deal\/([a-z0-9-]+)$/);
  if (hash === "#/about") renderAbout();
  else if (dealMatch) renderDeal(dealMatch[1]);
  else renderList();
  window.scrollTo(0, 0);
}

window.addEventListener("hashchange", route);
route();
