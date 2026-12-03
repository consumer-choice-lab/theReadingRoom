# The Reading Room: Study 3

Study 3 is a copy of Study 2 with a new catalogue. Everything else works as in Study 2 (described below).

## What is different from Study 2

- **Catalogue:** 24 books, 8 at each price level: **£1, £3 and £6** (no £9 books). Seven titles are new or changed: b01 The Case of the Christmas Card, b08 No Song for the Dead, b09 Don't Let Him In, b10 Our Beautiful Mess, b14 The Silent Patient, b17 The Hotel Avocado, b19 The Good Daughter (Karin Slaughter).
- **Full spend at these prices:** £18 can only be reached with 0, 3 or 6 of the £1 books, and with at most 10 books in total. The store already blocks checkout until exactly £18 is spent.
- **Covers** are in `study3/covers/` (`coversFolder: "covers/"` in `config.js`). They are JPEGs at most 300 px wide, about 25 KB each and 0.7 MB for all 25 (the original PNGs were 11.6 MB). To change a cover, replace its file in `covers/` with a small JPEG of the same name. The `cover` column in `books.csv` holds just the file name, e.g. `b01.jpg`.
- **Saved progress** uses its own keys (`readingroom3_`), so someone who did Study 1 or 2 starts fresh.
- **Unwanted book:** every participant gets one of their books (random, fixed per participant ID) replaced by u01, *What Got You Here Won't Get You There*, charged at the replaced book's price. This is the same as Study 2.

## Phase 2 conditions (Qualtrics Randomizer, `cond`)

- `cond=1` Pay in 4: £4.50 already paid, then £4.50 due in 2, 3 and 4 weeks. £13.50 left in the £18 budget.
- `cond=0` Credit card: £18 due in 4 weeks. £0 left in the £18 budget.

## Test links

- Store: `https://consumer-choice-lab.github.io/theReadingRoom/study3/?pid=TEST1`
- Chosen books: `https://consumer-choice-lab.github.io/theReadingRoom/study3/chosen.html?books=b01,b09,b14`
- Reader: `https://consumer-choice-lab.github.io/theReadingRoom/study3/reader.html?pid=TEST1&books=b01,b08,b19,b09,b10,b14&cond=1` (and `cond=0`)

## Qualtrics

Copy the Study 2 survey. The Survey Flow, embedded data fields and question JavaScript stay the same. The only change is `study2/` → `study3/` in the three iframe addresses.

---

# Study 2 notes (still apply)

# The Reading Room: Study 2

This is a copy of the original store with these changes:

- **Phase 1:** the grid shows cover, title, author, price and **Add to basket**. Clicking a book no longer opens a product page. Prices are in pounds.
- **Phase 2:** each book shows its description (the `blurb` column of `books.csv`) instead of the Google preview.
- **Payment card in Phase 2:**
  - `cond=1`, Pay in 4: £4.50 paid, then £4.50 due in 2, 3 and 4 weeks. **£13.50 left** in the £18 budget.
  - `cond=0`, credit card: a card icon with **£18 due in 4 weeks**. **£0 left** in the £18 budget.
- **The card updates as participants decide.**
  - Pay in 4: returns come off the three remaining payments. If returns exceed what is still owed, the difference is refunded to the budget.
  - Credit card: the amount due falls by each returned book's price, and the budget goes up by the same amount.

It lives in the `study3` folder, so the original store at the top of the repository is unchanged.

## Upload

In github.dev, drag the whole `study3` folder onto the Explorer panel at the top level of the repository, next to the existing files. Commit as before.

- Store: `https://consumer-choice-lab.github.io/theReadingRoom/study3/?pid=TEST1`
- Reader: `https://consumer-choice-lab.github.io/theReadingRoom/study3/reader.html?pid=TEST1&books=b08,b12,b21,b20,b23&cond=1` (or `cond=0`)

Saved progress is kept separately from the original store, so a participant who took the first study starts fresh here.

## Qualtrics

Use the same setup as the first study (see `qualtrics-snippets.md` in the main folder), with these changes:

- **Iframe addresses:** add `study3/` after `theReadingRoom/`:
  - Phase 1: `https://consumer-choice-lab.github.io/theReadingRoom/study3/?pid=${e://Field/PROLIFIC_PID}&rid=${e://Field/ResponseID}`
  - Phase 2: `https://consumer-choice-lab.github.io/theReadingRoom/study3/reader.html?pid=${e://Field/PROLIFIC_PID}&books=${e://Field/bs_items}&cond=${e://Field/cond}&minsecs=60`
- **Question JavaScript:** no change. The message names and origin are the same.
- **Phase 2 embedded data:** add `rd_due_p` and `rd_budget_left_p`. Remove `rd_pdate`, which is no longer sent.

## New and changed Phase 2 fields

All amounts are in pence.

| Field | Meaning |
|---|---|
| `rd_budget_left_p` | Left in the £18 budget after returns. With no returns: 1350 for Pay in 4, 0 for credit card |
| `rd_due_p` | Still to pay after returns |
| `rd_paid_p` | Pay in 4: first payment actually kept (450, or less if refunded). Credit card: 0 |
| `rd_refund_p` | Pay in 4: amount refunded to the budget. Credit card: 0 |
| `rd_plan` | Pay in 4: `0:450:paid|14:450|21:450|28:450` (after returns). Credit card: `28:1800:card` |

## Showing the chosen books in Qualtrics (end of Phase 1)

There are two ways to do this. You can use either or both.

### Option A: a page with covers (recommended)

`chosen.html` shows the books a participant picked, with covers, titles, authors, prices and the total. It only displays them. It saves nothing and sends nothing to Qualtrics.

In a new Text / Graphic question placed after the Phase 1 store (in a later block, so `bs_items` is already filled in), use the HTML view and paste:

```html
<iframe src="https://consumer-choice-lab.github.io/theReadingRoom/study3/chosen.html?books=${e://Field/bs_items}"
        style="width:100%;height:620px;border:0" title="Your books"></iframe>
```

Options you can add to the address:
- `&prices=0` hides the prices and the total.
- `&heading=Your%20order` changes the heading. The default heading is set by `chosenHeading` in `config.js`.

Test link: `https://consumer-choice-lab.github.io/theReadingRoom/study3/chosen.html?books=b08,b12,b21`

### Option B: piped text, no iframe

The Phase 1 store now also sends two more fields:

| Field | Meaning |
|---|---|
| `bs_titles` | Chosen titles in basket order, separated by ` \| ` |
| `bs_list_html` | The chosen books as a bulleted list: **title** by author (£price) |

Add both to the Phase 1 embedded data in the Survey Flow, like the other `bs_` fields. Then pipe them into any question text, e.g. `You chose: ${e://Field/bs_list_html}`.

### Important

The field must be filled in before the page that shows it, so put the reveal question in a block **after** the page with the Phase 1 store, not on the same page.

## Per-book fields for rating questions

The Phase 1 store also sends one set of fields per basket slot, in the order books were added (slots 1 to 10, because £18 buys at most 10 books). Empty slots are blank.

| Field | Meaning |
|---|---|
| `bs_b1_id` … `bs_b10_id` | Book ID in that slot, e.g. b08. Use this to match ratings to books in the analysis |
| `bs_b1_title` … `bs_b10_title` | Title |
| `bs_b1_author` … `bs_b10_author` | Author |
| `bs_b1_cover` … `bs_b10_cover` | Full https:// address of the cover image |

Add the ones you use to the Embedded Data at the top of the Survey Flow (always include the `_id` fields), and add them to the `FIELDS` list in the Phase 1 question JavaScript. The JavaScript in the guide adds all 40 automatically.

Rating question: a Matrix table with 10 rows, row N's text = `${e://Field/bs_bN_title}`, and row display logic "Embedded Data `bs_bN_id` Is Not Empty". Put it on a page after the store (page break, or a later block).

## Phase 2 shipment mistake (unwanted book)

Every participant gets one of their books swapped in Phase 2. The book to swap is picked at random, but fixed per participant ID, so it stays the same on reload. It is replaced by the off-genre book in `books.csv` whose `role` column is `unwanted`, charged at the price of the book it replaces, so the order stays £18. Its tab shows an amber **Sent in error** label, and the decision panel says: "This isn't the book you ordered. You ordered [ordered title]; this is [unwanted title], charged at £X. Do you want to keep or return it?"

- Edit the `u01` row at the bottom of `books.csv`: title, author, genre, blurb, and `cover` (e.g. `u01.jpg`, placed in `study3/covers/`). Its price column is ignored. Keep `role` = `unwanted`.
- The unwanted book never appears in the Phase 1 store.
- `unwantedSwap: false` in `config.js` turns the swap off for everyone; `&swap=0` in the reader address turns it off for one participant.
- `rd_books`, `rd_keeps` and `rd_returns` list `u01` in place of the swapped book.

New Phase 2 fields:

| Field | Meaning |
|---|---|
| `rd_swap_pos` | Which slot (1 = first book) was swapped |
| `rd_swap_out` | ID of the book the participant ordered |
| `rd_swap_in` | ID of the unwanted book sent instead (u01) |
| `rd_swap_p` | Its price in pence (same as the ordered book) |
| `rd_swap_dec` | K = kept, R = returned |
