/* Study 2: read-only page that reveals the books a participant chose in Phase 1.
   Meant to be shown in a Qualtrics iframe after the Phase 1 store, e.g.
     chosen.html?books=${e://Field/bs_items}
   URL parameters:
     books    comma-separated book IDs from Phase 1 (bs_items), e.g. b03,b07
     pid, rid optional: if books is empty, the basket saved by the store for this pid/rid is used
     heading  optional heading text (default from config.js chosenHeading)
     prices   0 hides prices and the total (default: shown)
   Sends nothing back to Qualtrics and saves nothing.
*/
window.startApp = function () {
  "use strict";
  var CFG = window.STORE_CONFIG, BY_ID = {};
  window.CATALOGUE.forEach(function (b) { BY_ID[b.id] = b; });

  var qs = new URLSearchParams(location.search);
  var IDS = (qs.get("books") || "").split(",").map(function (s) { return s.trim(); })
    .filter(function (id, i, a) { return BY_ID[id] && a.indexOf(id) === i; });
  // Fallback: if Qualtrics passed no book list, use the basket this browser saved in the Phase 1 store
  // (same participant ID and ResponseID). Only used when the books= parameter is empty.
  if (!IDS.length) {
    try {
      var _pid = (qs.get("pid") || "").slice(0, 64) || "TEST", _rid = (qs.get("rid") || "").slice(0, 64);
      var _st = JSON.parse(sessionStorage.getItem("readingroom2_" + _pid + (_rid ? "_" + _rid : "")));
      if (_st && _st.done && _st.basket) IDS = _st.basket.filter(function (id, i, a) { return BY_ID[id] && a.indexOf(id) === i; });
    } catch (e) {}
  }
  var SHOW_PRICES = qs.get("prices") !== "0";
  var HEADING = (qs.get("heading") || CFG.chosenHeading || "The books you chose").slice(0, 200);

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function gbp(p) { return (CFG.currency || "£") + (p / 100).toFixed(2); } // amounts are in pence

  // Same cover as the store: image if books.csv gives one, typographic cover otherwise.
  function cover(b) {
    var img = b.cover ? '<img src="' + esc(b.cover) + '" alt="" onerror="this.parentNode.classList.remove(\'has-img\');this.remove()">' : "";
    return '<div class="cover' + (img ? " has-img" : "") + '" style="background:' + esc(b.colour) + '" aria-hidden="true">' + img +
      '<span class="ct">' + esc(b.title) + '</span><span class="ca">' + esc(b.author) + "</span></div>";
  }

  document.title = CFG.storeName;
  document.getElementById("brand").textContent = CFG.storeName;
  var app = document.getElementById("app");

  if (!IDS.length) {
    app.innerHTML = '<p class="empty">No books were found for this participant. Please contact the research team.</p>';
    return;
  }

  var total = IDS.reduce(function (s, id) { return s + BY_ID[id].price; }, 0);
  app.innerHTML =
    '<section class="chosen">' +
    "<h1>" + esc(HEADING) + "</h1>" +
    '<p class="chosen-sub">' + IDS.length + " book" + (IDS.length === 1 ? "" : "s") +
    (SHOW_PRICES ? " · " + gbp(total) + " in total" : "") + "</p>" +
    '<div class="chosen-grid">' + IDS.map(function (id) {
      var b = BY_ID[id];
      return '<div class="card"><div class="card-info">' + cover(b) +
        '<span class="title">' + esc(b.title) + '</span><span class="author">' + esc(b.author) + "</span>" +
        (SHOW_PRICES ? '<span class="price">' + gbp(b.price) + "</span>" : "") + "</div></div>";
    }).join("") + "</div></section>";
};
