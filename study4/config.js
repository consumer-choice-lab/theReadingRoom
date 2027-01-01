/* ------------------------------------------------------------------
   STUDY 4 CONFIGURATION: edit this file, not store.js or reader.js
   All amounts are in cents (1500 = $15.00).
   ------------------------------------------------------------------ */
window.STORE_CONFIG = {
  storeName: "The Reading Room",
  currency: "$",
  locale: "en-US",

  // Endowment. Every book costs $3 (books.csv), so $15 buys exactly 5 books.
  // For an $18 / 6-book version: budgetCents 1800, minItems 6, maxItems 6. The text below updates itself.
  budgetCents: 1500,
  minItems: 5,
  maxItems: 5,

  // true = checkout is blocked until the whole endowment is spent.
  requireFullSpend: true,

  format: "Kindle ebook",

  // Covers. "links" = load each cover from the cover_url column of books.csv.
  // "files" = load b01.jpg ... b24.jpg from the covers folder (recommended for the live study).
  // If a cover does not load, the store shows a plain cover with the title and author.
  coverSource: "links",
  coversFolder: "covers/",

  // "random" (seeded by participant ID, so the order is stable on reload) or "fixed"
  gridOrder: "random",

  // {budget}, {price} and {n} are filled in from the settings above and books.csv.
  instructions:
    "You have <strong>{budget}</strong> to spend, and every book costs <strong>{price}</strong>. " +
    "Please choose the <strong>{n} books</strong> you would most like to have. " +
    "You must spend the <strong>full {budget}</strong>. " +
    "When you are happy with your choices, click <strong>Basket</strong>, then press <strong>Checkout</strong>.",

  chosenHeading: "The books you chose",

  /* ---------------- PHASE 2 (reader.html) ----------------
     The condition comes from Qualtrics in the address:
       cond=1  BNPL      $3.75 paid today, then $3.75 due in 2, 3 and 4 weeks. $11.25 left in the budget.
       cond=0  LumpSum   $15 on a credit card, due in 4 weeks. $0 left in the budget (as in Studies 2 and 3).
     Any other value shows a test-mode message and no payment plan. */
  paymentPlans: {
    BNPL: { name: "Pay in 4" },
    LumpSum: { name: "Credit card" }
  },

  // true = Phase 2 opens with a checkout page where participants press a button to pay.
  // false = Phase 2 opens on the books, with the payment shown as already made (as in Study 3).
  checkoutStep: false,

  // Budget on the keep/return page: "line" = as in Studies 2 and 3; "cash" = counts only money already taken
  // (credit card stays at $15); "none" = no budget shown; "bar" = bar of the money left;
  // "bar2" = bar that also shades the part Pay in 4 still has to pay.
  budgetView: "none",

  // Shipment mistake: one of each participant's chosen books (picked at random, fixed per participant ID) is
  // replaced by the books.csv row with role "unwanted", charged at the price of the book it replaces.
  // false = off; &swap=0 in the address turns it off for one person.
  unwantedSwap: true,

  // Order of the chosen books in Phase 2: "random" (seeded by participant ID) or "basket" (order added in Phase 1).
  readerOrder: "random",

  readerIntro:
    "<p class=\"steps-h\">Here are the books in your order. For <strong>each</strong> book:</p>" +
    "<ol class=\"steps\">" +
    "<li><strong>Click the book</strong> in the row below (books still to do are marked <span class=\"badge todo\">Decide</span>).</li>" +
    "<li><strong>Read</strong> its description.</li>" +
    "<li>Click the green <strong>Keep</strong> or the red <strong>Return</strong> button.</li>" +
    "</ol>" +
    "<p class=\"steps-f\">When every book shows Keep or Return, press <strong>Confirm my order</strong>.</p>",

  // Only redirect back to these hosts when ?ret= is used.
  allowedReturnHosts: ["qualtrics.com"],

  // Origin of the Qualtrics page that may receive the data. "*" is fine for piloting;
  // for the live study use your own address, e.g. "https://yourbrand.qualtrics.com".
  parentOrigin: "*"
};
