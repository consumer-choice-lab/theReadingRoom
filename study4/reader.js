/* Study 4, Phase 2: checkout, order review with payment condition, book descriptions, and keep/return decisions.
   URL parameters:
     pid      participant ID
     rid      Qualtrics ResponseID (optional; a new response starts fresh)
     books    comma-separated book IDs from Phase 1 (bs_items), e.g. b03,b07
     cond     payment condition from the Qualtrics Randomizer: 1 = BNPL (Pay in 4), 0 = credit card, due in 4 weeks
          minsecs  optional: minimum total seconds with the samples before the order can be confirmed
     ret      return URL (redirect mode only)
   Output (all strings, sent to Qualtrics on confirm):
     rd_pid, rd_cond (1 / 0 / none), rd_cond_label (BNPL / LumpSum / none), rd_books, rd_keeps, rd_returns, rd_n_books, rd_n_returned, rd_return_rate,
     rd_order_p, rd_kept_p, rd_returned_p (cents), rd_plan ("day:cents[:paid|:card]|..." counted from the purchase date),
     rd_paid_p (already paid), rd_refund_p (refunded to budget), rd_due_p (still to pay), rd_budget_left_p (left in budget),
     rd_secs ("b03:41.2,b07:12.0"), rd_seq, rd_total, rd_declog ("secs,id,K|R;..."), rd_confirm_secs,
     rd_chosen_n, rd_chosen_returned, rd_chosen_return_rate (books the participant chose, without the unwanted book),
     rd_swap_pos (slot swapped, 1 = first), rd_swap_out (book ordered), rd_swap_in (unwanted book), rd_swap_p (cents), rd_swap_dec (K / R),
     rd_checkout_secs (seconds until the pay button was pressed; blank if the checkout page is off)
     swap     optional: 0 turns the unwanted book off
     checkout optional: 0 skips the checkout page (for testing)
*/
window.startApp = function () {
  "use strict";
  var CFG = window.STORE_CONFIG, BY_ID = {};
  window.CATALOGUE.forEach(function (b) { BY_ID[b.id] = b; });

  var qs = new URLSearchParams(location.search);
  var PID = (qs.get("pid") || "TEST").slice(0, 64);
  var IDS = (qs.get("books") || "").split(",").map(function (s) { return s.trim(); })
    .filter(function (id, i, a) { return BY_ID[id] && a.indexOf(id) === i; });
  // Fallback: if Qualtrics passed no book list, use the basket this browser saved in the Phase 1 store
  // (same participant ID and ResponseID). Only used when the books= parameter is empty.
  if (!IDS.length) {
    try {
      var _pid = (qs.get("pid") || "").slice(0, 64) || "TEST", _rid = (qs.get("rid") || "").slice(0, 64);
      var _st = JSON.parse(sessionStorage.getItem("readingroom4_" + _pid + (_rid ? "_" + _rid : "")));
      if (_st && _st.done && _st.basket) IDS = _st.basket.filter(function (id, i, a) { return BY_ID[id] && a.indexOf(id) === i; });
    } catch (e) {}
  }
  var MIN = parseFloat(qs.get("minsecs")) || 0;
  // Budget in cents: the budget endowment from config.js (or ?budget=1500), not the order total.
  var BUDGET = parseInt(qs.get("budget"), 10); if (!(BUDGET > 0)) BUDGET = CFG.budgetCents;
  var COND = (function (c) {
    c = (c || "").trim();
    if (c === "1") return "BNPL";      // Qualtrics coding: cond = 1
    if (c === "0") return "LumpSum";   // Qualtrics coding: cond = 0 (credit card, due in 4 weeks)
    c = c.toLowerCase().replace(/[^a-z]/g, "");
    if (c === "bnpl" || c === "payin4") return "BNPL";
    if (c === "lumpsum" || c === "ls" || c === "delayed" || c === "delayedlumpsum") return "LumpSum";
    return "";
  })(qs.get("cond"));
  // How the budget is shown on the keep/return page: line | cash | none | bar | bar2 (config.js, or &view= for previews)
  var VIEW = qs.get("view") || CFG.budgetView || "line";
  var PLAN = COND ? CFG.paymentPlans[COND] : null;
  var IN_FRAME = (function () { try { return window.self !== window.top; } catch (e) { return true; } })();
  var RET = (function (raw) {
    if (!raw) return null;
    try {
      var u = new URL(raw);
      return u.protocol === "https:" && CFG.allowedReturnHosts.some(function (h) { return u.hostname === h || u.hostname.slice(-(h.length + 1)) === "." + h; }) ? u : null;
    } catch (e) { return null; }
  })(qs.get("ret"));

  var $ = function (id) { return document.getElementById(id); };
  var tabs = $("tabs"), pane = $("pane"), note = $("note"), planEl = $("plan"), decideEl = $("decide");
  $("brand").textContent = CFG.storeName;
  $("intro").innerHTML = CFG.readerIntro;

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function gbp(p) { return (CFG.currency || "$") + (p / 100).toFixed(2); } // amounts are in cents

  /* ---------- state (survives a reload within the session) ---------- */
  var RID = (qs.get("rid") || "").slice(0, 64);
  // One saved state per survey response: a new Qualtrics response (new ResponseID) starts fresh.
  // Order of the books: random for each participant, separate from the order in Phase 1.
  // It is seeded by participant ID, so it stays the same on reload. The order shown is saved in rd_books.
  (function () {
    if (CFG.readerOrder === "basket") return;
    var seed = qs.get("pid") ? "p:" + PID : RID ? "r:" + RID : null, i, j, t;
    if (!seed) {
      try { seed = sessionStorage.getItem("readingroom4_p2_seed"); } catch (e) {}
      if (!seed) { seed = "s:" + Math.random(); try { sessionStorage.setItem("readingroom4_p2_seed", seed); } catch (e) {} }
    }
    seed = "phase2|" + seed;
    var h = 2166136261;
    for (i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
    var rnd = function () { h += 0x6D2B79F5; var x = h; x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
    IDS.sort();
    for (i = IDS.length - 1; i > 0; i--) { j = Math.floor(rnd() * (i + 1)); t = IDS[i]; IDS[i] = IDS[j]; IDS[j] = t; }
  })();
  // Shipment mistake: replace one chosen book (random, but fixed for this participant) with the
  // books.csv row whose role is "unwanted", charged at the price of the book it replaces.
  var ORDERED = IDS.slice(), SWAP = null;   // ORDERED = what the participant bought; shown at checkout
  (function () {
    var unw = window.CATALOGUE.filter(function (b) { return b.role === "unwanted"; })[0];
    if (CFG.unwantedSwap === false || qs.get("swap") === "0" || !unw || !IDS.length || IDS.indexOf(unw.id) > -1) return;
    var seed = "swap:" + (qs.get("pid") ? PID : RID || IDS.join(".")), h = 2166136261;
    for (var i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
    var pos = (h >>> 0) % IDS.length, out = BY_ID[IDS[pos]];
    BY_ID[unw.id] = Object.assign({}, unw, { price: out.price });
    SWAP = { pos: pos, out: out.id, inId: unw.id, price: out.price };
    IDS = IDS.slice(); IDS[pos] = unw.id;
  })();
  function isSwap(id) { return !!SWAP && id === SWAP.inId; }
  var KEY = "readingroom4_p2_" + PID + "_" + IDS.join(".") + (RID ? "_" + RID : "");
  var state = (function () { try { return JSON.parse(sessionStorage.getItem(KEY)); } catch (e) { return null; } })() ||
    { start: Date.now(), secs: {}, seq: [], dec: {}, declog: [], done: false, payload: null };
  IDS.forEach(function (id) { if (!state.secs[id]) state.secs[id] = 0; });
  function save() { try { sessionStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
  function t() { return ((Date.now() - state.start) / 1000).toFixed(1); }

  var current = null, since = 0;
  function stop() { if (current && since) { state.secs[current] += (Date.now() - since) / 1000; save(); } since = 0; }
  function start() { if (current && !document.hidden && !state.done) since = Date.now(); }
  document.addEventListener("visibilitychange", function () { document.hidden ? stop() : start(); });

  if (!IDS.length) {
    planEl.remove(); decideEl.remove();
    pane.innerHTML = '<p class="empty">No books were found for this participant. Please contact the research team.</p>';
    $("doneBtn").disabled = true;
    return;
  }

  /* ---------- money ---------- */
  // All amounts in cents. The endowment equals the Phase 1 order (participants spent it all).
  function orderTotal() { return IDS.reduce(function (s, id) { return s + BY_ID[id].price; }, 0); }
  function keptTotal() { return IDS.reduce(function (s, id) { return s + (state.dec[id] === "R" ? 0 : BY_ID[id].price); }, 0); }
  // Equal split; leftover cents go on the earliest payments.
  function split(total, n) {
    var base = Math.floor(total / n), extra = total - base * n, out = [];
    for (var i = 0; i < n; i++) out.push(base + (i < extra ? 1 : 0));
    return out;
  }
  // BNPL: a quarter of the order is paid today. Returns come off the 3 remaining payments;
  //   anything beyond what is still owed is refunded to the budget.
  // LumpSum: the kept amount goes on a credit card, due in 4 weeks. Each return lowers it and frees the budget.
  function plan(kept) {
    var order = orderTotal();
    if (COND === "BNPL") {
      var first = split(order, 4)[0];
      var taken = Math.min(first, kept), owed = kept - taken, rest = split(owed, 3);
      return { pays: [{ day: 0, cents: taken, paid: true }, { day: 14, cents: rest[0] }, { day: 21, cents: rest[1] }, { day: 28, cents: rest[2] }],
               paid: taken, refund: first - taken, due: owed, left: BUDGET - taken };
    }
    if (COND === "LumpSum") return { pays: [{ day: 28, cents: kept, card: true }], paid: 0, refund: 0, due: kept, left: VIEW === "cash" ? BUDGET : BUDGET - kept };
    return { pays: [], paid: 0, refund: 0, due: 0, left: 0 };
  }

  /* ---------- payment card ---------- */
  var CARD_SVG = '<svg class="cc" viewBox="0 0 48 32" aria-hidden="true"><rect x="1" y="1" width="46" height="30" rx="4" fill="#1f3b5c"/>' +
    '<rect x="1" y="7" width="46" height="6" fill="#0d1f33"/><rect x="6" y="19" width="9" height="7" rx="1.5" fill="#e0b43a"/>' +
    '<rect x="20" y="22" width="20" height="2.5" rx="1" fill="#9fb3c8"/></svg>';
  var REL = { 0: "Paid", 14: "Due in 2 weeks", 21: "Due in 3 weeks", 28: "Due in 4 weeks" };
  function timeline(P) {
    return '<ol class="timeline">' + P.pays.map(function (s) {
      return '<li class="pay' + (s.paid ? " now" : "") + '"><span class="dot" aria-hidden="true">' + (s.paid ? "✓" : "") + "</span>" +
        '<span class="amt">' + gbp(s.paid ? s.cents + P.refund : s.cents) + '</span><span class="rel">' + REL[s.day] + "</span>" +
        (s.paid && P.refund ? '<span class="date">' + gbp(P.refund) + " refunded</span>" : "") + "</li>";
    }).join("") + "</ol>";
  }

  /* ---------- checkout page (first page of Phase 2) ---------- */
  var MAIN = ["intro", "plan", "tabs", "decide", "pane", "note"];
  function checkoutView() {
    var P = plan(orderTotal()), today = P.paid, n = IDS.length, later = "";
    MAIN.forEach(function (id) { $(id).hidden = true; }); $("doneBtn").hidden = true;
    var laterBNPL = "Then 3 more interest-free payments of " + gbp(split(orderTotal(), 4)[1]) + ", due in 2, 3 and 4 weeks.";
    var laterCard = gbp(orderTotal()) + " goes on your credit card and is due in 4 weeks.";
    later = COND === "BNPL" ? laterBNPL : laterCard;
    /* the other condition's line is laid out invisibly behind it, so the page is the same height in both conditions at any width */
    var ghost = COND === "BNPL" ? laterCard : laterBNPL;
    var c = $("checkout"); c.hidden = false;
    c.innerHTML = "<h1>Checkout</h1>" +
      '<ul class="sum-list">' + ORDERED.map(function (id) { return "<li><span>" + esc(BY_ID[id].title) + '</span><span class="sum-price">' + gbp(BY_ID[id].price) + "</span></li>"; }).join("") + "</ul>" +
      '<div class="co-row"><span>Your order of ' + n + " book" + (n === 1 ? "" : "s") + "</span><strong>" + gbp(orderTotal()) + "</strong></div>" +
      '<div class="co-pay"><div class="plan-name">' + esc(PLAN.name) + "</div>" +
      '<div class="co-row big"><span>' + (COND === "LumpSum" ? "Pay in Full" : "To pay today") + "</span><strong>" + gbp(COND === "LumpSum" ? P.due : today) + '</strong></div><div class="co-later"><p>' + later + '</p><p class="ghost" aria-hidden="true">' + ghost + "</p></div></div>" +
      '<div class="budget-left"><span>Left in your ' + gbp(BUDGET).replace(".00", "") + " budget after this</span><strong>" + gbp(P.left) + "</strong></div>" +
      '<button type="button" class="primary" id="payBtn">' + (COND === "LumpSum" ? "Pay " + gbp(P.due).replace(".00", "") : "Pay " + gbp(today) + " now") + "</button>";
    $("payBtn").onclick = function () {
      state.payAt = t(); save(); c.hidden = true;
      MAIN.forEach(function (id) { $(id).hidden = false; }); $("doneBtn").hidden = false;
      renderPlan(); show(IDS[0]); window.scrollTo(0, 0);
    };
  }

  function renderPlan() {
    var order = orderTotal(), kept = keptTotal(), returned = order - kept;
    var head = '<div class="plan-order"><span>Your order of ' + IDS.length + " book" + (IDS.length === 1 ? "" : "s") +
      "</span><strong>" + gbp(order) + "</strong></div>";
    if (!PLAN) {
      planEl.innerHTML = head + '<p class="note warn">Test mode: no payment condition was supplied (add &amp;cond=1 for Pay in 4 or &amp;cond=0 for credit card).</p>';
      return;
    }
    var P = plan(kept), body;
    var budget = '<div class="budget-left"><span>Left in your ' + gbp(BUDGET).replace(".00", "") + " budget</span><strong>" + gbp(P.left) + "</strong></div>";
    if (VIEW === "none") budget = "";
    if (VIEW === "bar" || VIEW === "bar2") {
      var w = function (c) { return (100 * c / BUDGET).toFixed(2) + "%"; };
      var owed = VIEW === "bar2" && COND === "BNPL" ? P.due : 0;   // part of the budget left that later payments will use
      budget = '<div class="bbar-h">Your ' + gbp(BUDGET).replace(".00", "") + ' budget</div>' +
        '<div class="bbar"><span class="free" style="width:' + w(P.left - owed) + '"></span><span class="owed" style="width:' + w(owed) + '"></span>' +
        '<strong' + (P.left - owed < 0.2 * BUDGET ? ' class="dark"' : "") + ">" + gbp(P.left) + " left</strong></div>" +
        (VIEW === "bar2" && COND === "BNPL" ? '<p class="bbar-n">Lighter part: ' + gbp(owed) + " still to pay</p>" : "");
    }
    if (COND === "LumpSum") {
      body = '<div class="plan-name">' + esc(PLAN.name) + "</div>" +
        '<div class="plan-head">You paid with credit card</div>' +
        '<div class="card-due">' + CARD_SVG + '<div><div class="amt">' + gbp(P.due) + '</div><div class="rel">Due in 4 weeks</div></div></div>';
    } else {
      body = '<div class="plan-name">' + esc(PLAN.name) + "</div>" +
        '<div class="plan-head">' + "You paid with " + esc(PLAN.name) + ": 4 interest-free payments" + "</div>" +
        timeline(P);
    }
    var foot = "";
    if (returned > 0) {
      var offLater = returned - P.refund, bits = [];
      if (COND === "LumpSum") bits.push(gbp(returned) + " taken off your credit card payment");
      else {
        if (offLater > 0) bits.push(gbp(offLater) + " taken off your remaining payments");
        if (P.refund > 0) bits.push(gbp(P.refund) + " refunded" + (VIEW === "none" ? "" : " to your budget"));
      }
      foot = '<p class="plan-ret">Updated for your returns: ' + bits.join(" and ") + ".</p>";
    }
    planEl.innerHTML = head + budget + body + foot;
  }

  /* ---------- tabs and keep/return ---------- */
  function badge(id) {
    var d = state.dec[id];
    return d === "K" ? '<span class="badge keep">✓ Keep</span>' : d === "R" ? '<span class="badge ret">↩ Return</span>' : '<span class="badge todo">Decide</span>';
  }
  function nDecided() { return IDS.filter(function (id) { return state.dec[id]; }).length; }
  function nextUndecided() {
    var i = IDS.indexOf(current);
    for (var k = 1; k <= IDS.length; k++) { var id = IDS[(i + k) % IDS.length]; if (!state.dec[id]) return id; }
    return null;
  }
  // Header button shows progress and only looks active once every book has a decision.
  function renderProgress() {
    var n = nDecided(), all = n === IDS.length, btn = $("doneBtn");
    btn.innerHTML = all ? "Confirm my order →" :
      'Confirm<span class="long"> my order</span> (' + n + "/" + IDS.length + '<span class="long"> decided</span>)';
    btn.classList.toggle("ready", all);
  }
  function renderTabs() {
    tabs.innerHTML = IDS.map(function (id) {
      var b = BY_ID[id];
      return '<button class="tab' + (state.dec[id] ? "" : " undecided") + '" role="tab" type="button" data-id="' + id + '" aria-selected="' + (id === current) + '">' +
        esc(b.title) + "<small>" + esc(b.author) + " · " + gbp(b.price) + "</small>" +
        (COND === "BNPL" ? '<small class="inst">' + "4 payments of " + gbp(split(b.price, 4)[0]) + "</small>" : "") +
        (isSwap(id) ? '<span class="badge err">Sent in error</span> ' : "") + badge(id) + "</button>";
    }).join("");
    tabs.querySelectorAll(".tab").forEach(function (el) { el.onclick = function () { show(el.getAttribute("data-id")); }; });
  }
  function renderDecide() {
    var b = BY_ID[current], d = state.dec[current], n = nDecided(), next = nextUndecided();
    var pos = IDS.indexOf(current) + 1;
    var status;
    if (!d) status = '<p class="d-status todo">You have not decided on this book yet. Read its description below, then click <strong>Keep</strong> or <strong>Return</strong>.</p>';
    else if (next) status = '<p class="d-status ok">You chose to <strong>' + (d === "K" ? "keep" : "return") + "</strong> this book. You can change your mind until you confirm.</p>" +
      '<button type="button" class="next-btn" id="nextBtn">Next book to decide →</button>';
    else status = '<p class="d-status ok">You have decided on all ' + IDS.length + " books. Press <strong>Confirm my order</strong> (top right) to finish.</p>" +
      '<button type="button" class="next-btn" id="finishBtn">Confirm my order →</button>';
    decideEl.className = "decide" + (d ? " decided" : " pending");
    decideEl.innerHTML =
      '<div class="d-head"><span class="d-count">Book ' + pos + " of " + IDS.length + " · " + n + " decided</span>" +
      (isSwap(current)
        ? '<span class="q">This isn\'t the book you ordered. You ordered <strong>' + esc(BY_ID[SWAP.out].title) + "</strong>; this is <strong>" +
          esc(b.title) + "</strong>, charged at " + gbp(b.price) + ". Do you want to keep or return it?</span></div>"
        : '<span class="q">Do you want to keep or return <strong>' + esc(b.title) + "</strong>?</span></div>") +
      '<div class="d-btns">' +
      '<button type="button" class="choice keep" data-v="K" aria-pressed="' + (d === "K") + '"><span class="ic" aria-hidden="true">✓</span><span>Keep</span></button>' +
      '<button type="button" class="choice ret" data-v="R" aria-pressed="' + (d === "R") + '"><span class="ic" aria-hidden="true">↩</span><span>Return</span></button>' +
      "</div>" + status;
    decideEl.querySelectorAll(".choice").forEach(function (el) {
      el.onclick = function () {
        var v = el.getAttribute("data-v");
        if (state.dec[current] === v) return;
        state.dec[current] = v; state.declog.push(t() + "," + current + "," + v); save();
        note.textContent = "";
        renderDecide(); renderTabs(); renderPlan(); renderProgress();
      };
    });
    var nb = $("nextBtn"); if (nb) nb.onclick = function () { show(nextUndecided()); window.scrollTo(0, 0); };
    var fb = $("finishBtn"); if (fb) fb.onclick = function () { $("doneBtn").click(); };
  }

  function show(id) {
    stop(); current = id; state.seq.push(id); save(); start();
    renderTabs(); renderDecide(); renderProgress();
    var b = BY_ID[id];
    var img = '<div class="cover' + (b.cover ? " has-img" : "") + '" style="background:' + esc(b.colour) + '" aria-hidden="true">' +
      (b.cover ? '<img src="' + esc(b.cover) + '" alt="" onload="coverLoaded(this)" onerror="coverFailed(this)">' : "") +
      '<span class="ct">' + esc(b.title) + '</span><span class="ca">' + esc(b.author) + "</span></div>";
    pane.innerHTML = '<article class="blurb"><div class="blurb-cover">' + img + "</div><div>" +
      "<h2>" + esc(b.title) + '</h2><p class="by">by ' + esc(b.author) + "</p>" +
      (b.blurb || "No description available.").split(/\n\s*\n/).map(function (para) {
        return "<p>" + esc(para.trim()).replace(/\n/g, "<br>") + "</p>";
      }).join("") + "</div></article>";
  }

  /* ---------- confirm ---------- */
  function buildPayload() {
    var keeps = IDS.filter(function (id) { return state.dec[id] === "K"; });
    var rets = IDS.filter(function (id) { return state.dec[id] === "R"; });
    var order = orderTotal(), kept = keptTotal();
    var own = IDS.filter(function (id) { return !isSwap(id); });          // the books they chose
    var ownRet = own.filter(function (id) { return state.dec[id] === "R"; }).length;
    var tot = IDS.reduce(function (s, id) { return s + state.secs[id]; }, 0);
    var log = state.declog.join(";"); if (log.length > 1500) log = log.slice(0, 1500) + ";TRUNC";
    return {
      rd_pid: PID, rd_cond: COND === "BNPL" ? "1" : COND === "LumpSum" ? "0" : "none",
      rd_cond_label: COND || "none", rd_books: IDS.join(","),
      rd_keeps: keeps.join(","), rd_returns: rets.join(","),
      rd_n_books: String(IDS.length), rd_n_returned: String(rets.length),
      rd_return_rate: (rets.length / IDS.length).toFixed(4),
      rd_chosen_n: String(own.length), rd_chosen_returned: String(ownRet),
      rd_chosen_return_rate: own.length ? (ownRet / own.length).toFixed(4) : "",
      rd_swap_pos: SWAP ? String(SWAP.pos + 1) : "", rd_swap_out: SWAP ? SWAP.out : "",
      rd_swap_in: SWAP ? SWAP.inId : "", rd_swap_p: SWAP ? String(SWAP.price) : "",
      rd_swap_dec: SWAP ? (state.dec[SWAP.inId] || "") : "",
      rd_order_p: String(order), rd_kept_p: String(kept), rd_returned_p: String(order - kept),
      rd_plan: (function (P) { return P.pays.map(function (s) { return s.day + ":" + s.cents + (s.paid ? ":paid" : s.card ? ":card" : ""); }).join("|"); })(plan(kept)),
      rd_paid_p: String(plan(kept).paid), rd_refund_p: String(plan(kept).refund),
      rd_due_p: String(plan(kept).due), rd_budget_left_p: String(plan(kept).left),
      rd_secs: IDS.map(function (id) { return id + ":" + state.secs[id].toFixed(1); }).join(","),
      rd_seq: state.seq.join(","), rd_total: tot.toFixed(1),
      rd_declog: log, rd_confirm_secs: t(),
      rd_checkout_secs: state.payAt || ""
    };
  }

  $("doneBtn").onclick = function () {
    if (state.done) return;
    stop();
    var tot = IDS.reduce(function (s, id) { return s + state.secs[id]; }, 0);
    var unopened = IDS.filter(function (id) { return state.seq.indexOf(id) < 0; });
    var undecided = IDS.filter(function (id) { return !state.dec[id]; });
    if (unopened.length) { note.textContent = "Please open every book before confirming."; start(); return; }
    if (undecided.length) { note.textContent = "Please choose Keep or Return for every book (" + undecided.length + " still to decide)."; start(); show(undecided[0]); return; }
    if (tot < MIN) { note.textContent = "Please spend a little longer looking at your books before confirming."; start(); return; }
    confirmModal();
  };

  function confirmModal() {
    var keeps = IDS.filter(function (id) { return state.dec[id] === "K"; });
    var rets = IDS.filter(function (id) { return state.dec[id] === "R"; });
    var kept = keptTotal(), P = plan(kept);
    var list = function (ids) { return ids.length ? "<ul>" + ids.map(function (id) { return "<li>" + esc(BY_ID[id].title) + " (" + gbp(BY_ID[id].price) + ")</li>"; }).join("") + "</ul>" : "<p>None</p>"; };
        var bg = document.createElement("div"); bg.className = "modal-bg";
    bg.innerHTML = '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="mt"><h2 id="mt">Confirm your order</h2>' +
      "<p><strong>Keeping</strong></p>" + list(keeps) + "<p><strong>Returning</strong></p>" + list(rets) +
      "<p>Amount returned: <strong>" + gbp(orderTotal() - kept) + "</strong>. " + esc(prizeText(keeps.length, orderTotal() - kept)) + "</p>" +
      "<p>Once confirmed, your choices cannot be changed.</p>" +
      '<div class="actions"><button class="secondary" id="cancel" type="button">Go back</button><button class="primary" id="ok" type="button">Confirm</button></div></div>';
    document.body.appendChild(bg); $("ok").focus();
    $("cancel").onclick = function () { state.declog.push(t() + ",modal,cancel"); save(); bg.remove(); start(); };
    $("ok").onclick = function () { bg.remove(); finish(); };
  }

  function finish() {
    state.payload = buildPayload(); state.done = true; save();
    send();
  }
  // e.g. "You stand a chance of winning the book you kept ($9.00) and $9.00 as a Prolific bonus."
  function prizeText(nKept, returned) {
    var kept = keptTotal(), parts = [];
    if (nKept) parts.push((nKept === 1 ? "the book" : "the " + nKept + " books") + " you kept (" + gbp(kept) + ")");
    if (returned) parts.push(gbp(returned) + " as a Prolific bonus");
    return "You stand a chance of winning " + parts.join(" and ") + ".";
  }
  function summaryHtml() {
    var keeps = IDS.filter(function (id) { return state.dec[id] === "K"; });
    var rets = IDS.filter(function (id) { return state.dec[id] === "R"; });
    var kept = keptTotal(), order = orderTotal();
    var list = function (ids) {
      return ids.length ? '<ul class="sum-list">' + ids.map(function (id) {
        return "<li><span>" + esc(BY_ID[id].title) + '</span><span class="sum-price">' + gbp(BY_ID[id].price) + "</span></li>";
      }).join("") + "</ul>" : '<p class="sum-none">None</p>';
    };
    var html = '<section class="summary">' +
      '<div class="sum-cols"><div><h2>Keeping (' + keeps.length + ")</h2>" + list(keeps) + "</div>" +
      "<div><h2>Returning (" + rets.length + ")</h2>" + list(rets) + "</div></div>" +
      '<div class="sum-total"><span>Order total</span><strong>' + gbp(order) + "</strong></div>" +
      '<div class="sum-total"><span>Books kept</span><strong>' + gbp(kept) + "</strong></div>" +
      '<div class="sum-total"><span>Amount returned</span><strong>' + gbp(order - kept) + "</strong></div>" +
      '<p class="sum-prize">' + prizeText(keeps.length, order - kept) + "</p>";
    return html + "</section>";
  }

  function send() {
    var p = state.payload;
    var btn = $("doneBtn"); if (btn) btn.hidden = true;
    var intro = $("intro"); if (intro) intro.hidden = true;
    tabs.hidden = true; decideEl.hidden = true; planEl.hidden = true; note.textContent = "";
    var summary = summaryHtml();
    window.scrollTo(0, 0);
    if (IN_FRAME) {
      // Send several times over ~10 s so the survey page receives it even if its script starts late.
      var msg = { type: "readingroom-reader-complete", payload: p };
      [0, 300, 1000, 2500, 5000, 10000].forEach(function (ms) {
        setTimeout(function () { window.parent.postMessage(msg, CFG.parentOrigin); }, ms);
      });
      pane.innerHTML = '<div class="done"><h1>Order confirmed</h1><p>Here is a summary of your order. Press the arrow button below to continue the survey.</p></div>' + summary;
    } else if (RET) {
      Object.keys(p).forEach(function (k) { RET.searchParams.set(k, p[k]); });
      location.replace(RET.toString());
    } else {
      pane.innerHTML = '<div class="done"><h1>Order confirmed</h1><p>Test mode: outside Qualtrics. The data that would be sent is shown below the summary.</p></div>' +
        summary + '<pre class="debug">' + esc(JSON.stringify(p, null, 2)) + "</pre>";
    }
  }

  // Fetch every cover in this order up front, so switching between books is instant.
  IDS.forEach(function (id) { if (BY_ID[id].cover) { var im = new Image(); im.decoding = "async"; im.src = BY_ID[id].cover; } });

  if (state.done) { send(); return; }
  if (PLAN && CFG.checkoutStep !== false && qs.get("checkout") !== "0" && !state.payAt) { checkoutView(); return; }
  renderPlan();
  show(IDS[0]);
};
