// Deal Hound's router: hash routes for the five pages, plus the search and
// filter controls on the deals page. Everything runs from the files in app/
// with no network request; store links are plain <a href> links out.

import { renderCompare, renderDeal, renderDeals, renderHow, renderOverview, renderStores } from "./views.js";

const root = document.getElementById("page");

function parseHash() {
  const raw = location.hash.replace(/^#\/?/, "");
  const [path, query] = raw.split("?");
  const params = new URLSearchParams(query || "");
  return { path, params };
}

function route() {
  const { path, params } = parseHash();
  const parts = path.split("/").filter(Boolean);
  let html = "";
  if (parts.length === 0) {
    html = renderOverview();
  } else if (parts[0] === "deals") {
    html = renderDeals({
      q: params.get("q") || "",
      category: params.get("category") || "",
      store: params.get("store") || "",
      minOff: params.get("minOff") || "0",
      sort: params.get("sort") || "pct",
    });
  } else if (parts[0] === "deal" && parts[1]) {
    html = renderDeal(decodeURIComponent(parts[1]));
  } else if (parts[0] === "compare") {
    html = renderCompare();
  } else if (parts[0] === "stores") {
    html = renderStores();
  } else if (parts[0] === "how") {
    html = renderHow();
  } else {
    html = `<section><h1>Page not found</h1><p>That page is not on this board. <a href="#/">Back to the overview</a>.</p></section>`;
  }
  root.innerHTML = html;
  document.querySelectorAll("nav a").forEach((a) => {
    const href = a.getAttribute("href") || "";
    a.classList.toggle("active", href === "#/" + (parts[0] || "") || (parts.length === 0 && href === "#/"));
  });
  const form = document.getElementById("filters");
  if (form) {
    const apply = () => {
      const q = document.getElementById("f-q").value.trim();
      const category = document.getElementById("f-cat").value;
      const store = document.getElementById("f-store").value;
      const minOff = document.getElementById("f-off").value;
      const sort = document.getElementById("f-sort").value;
      const next = new URLSearchParams();
      if (q) next.set("q", q);
      if (category) next.set("category", category);
      if (store) next.set("store", store);
      if (minOff !== "0") next.set("minOff", minOff);
      if (sort !== "pct") next.set("sort", sort);
      location.hash = "#/deals" + (next.toString() ? "?" + next.toString() : "");
    };
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      apply();
    });
    form.addEventListener("change", apply);
    const search = document.getElementById("f-q");
    search.addEventListener("input", () => {
      clearTimeout(search._timer);
      search._timer = setTimeout(apply, 400);
    });
  }
  window.scrollTo(0, 0);
}

window.addEventListener("hashchange", route);
route();
