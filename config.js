/* ------------------------------------------------------------------
   STUDY CONFIGURATION — edit this file, not store.js
   ------------------------------------------------------------------ */
window.STORE_CONFIG = {
  storeName: "The Reading Room",

  // Currency shown everywhere. Prices in books.csv are in this currency.
  currency: "£",
  locale: "en-GB",

  // Endowment in pence (1800 = £18.00). Can be overridden per participant with ?budget=1800
  budgetPence: 1800,

  // Minimum / maximum number of books a participant may check out with.
  // minItems: 0 lets participants keep the whole endowment as cash.
  minItems: 1,
  maxItems: 10,

  // true = Checkout is blocked until the whole endowment is spent (nothing left over).
  requireFullSpend: true,

  // Format label shown on product pages (per-book override: a "format" column in books.csv)
  format: "Kindle ebook",

  // Folder holding cover images, relative to index.html. "covers/" by default;
  // "" if the images sit next to index.html at the top of the repository.
  coversFolder: "covers/",

  // Grid order: "random" (seeded by participant ID, so stable on reload) or "fixed" (catalogue order)
  gridOrder: "random",

  // Text shown above the grid
  instructions:
    "You have <strong>£18</strong> to spend. Browse the books and add the ones you want to your basket. " +
    "You must spend the <strong>full £18</strong> and cannot go over it. " +
    "When you are happy with your basket, press <strong>Checkout</strong>.",

  /* ---------------- PHASE 2 (reader.html) ----------------
     The condition comes from Qualtrics in the reader's address: &cond=1 (BNPL) or &cond=0 (LumpSum).
     BNPL:    £4.50 paid, then £4.50 due in 2, 3 and 4 weeks. £13.50 left in the £18 budget.
     LumpSum: £18 charged to a credit card, due in 4 weeks. £0 left in the £18 budget.
     Returns update the schedule and the budget live (rules in reader.js, function plan). */
  paymentPlans: {
    BNPL: { name: "Pay in 4" },
    LumpSum: { name: "Credit card" }
  },

  /* Mistaken shipment (Phase 2): one randomly chosen book in each order is replaced by this book,
     charged at the price of the book it replaces. Fill in the real title before launch.
     cover: an image file in covers/ (e.g. x01.png); leave "" for a plain text cover.
     swapPrices: which price tiers (in pence) can be replaced, e.g. [300, 600, 900] to leave £1 books alone.
     Set swapBook: null to switch the swap off. */
  swapBook: {
    id: "x01",
    title: "[Unwanted book title]",
    author: "[Author]",
    cover: "",
    blurb: "[Placeholder description. Replace with the real blurb of the unwanted book before launch.]"
  },
  swapPrices: [100, 300, 600, 900],

  // Text shown at the top of the reader
  readerIntro:
    "<p class=\"steps-h\">Here are the books in your order. For <strong>each</strong> book:</p>" +
    "<ol class=\"steps\">" +
    "<li><strong>Click the book</strong> in the row below (books still to do are marked <span class=\"badge todo\">Decide</span>).</li>" +
    "<li><strong>Read</strong> its description.</li>" +
    "<li>Click the green <strong>Keep</strong> or the red <strong>Return</strong> button.</li>" +
    "</ol>" +
    "<p class=\"steps-f\">When every book shows Keep or Return, press <strong>Confirm my order</strong>.</p>",

  // Only redirect back to these hosts when ?ret= is used (prevents open redirects).
  allowedReturnHosts: ["qualtrics.com"],

  // Only accept the Qualtrics page as iframe parent from these origins ("*" while piloting).
  parentOrigin: "*"
};
