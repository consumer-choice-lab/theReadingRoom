# The Reading Room: Study 4

Built from Study 3. Studies 1 to 3 are not changed.

- **Phase 1** (`index.html`): 24 books, all $3. Participants have $15 and must choose exactly 5 books.
- **Phase 2** (`reader.html`): checkout page, then one description and one Keep / Return decision per book. One chosen book is replaced by an unwanted book, marked "Sent in error".
- **Your books** (`chosen.html`): shows the Phase 1 choices.

## Test links

- Store: https://consumer-choice-lab.github.io/theReadingRoom/study4/?pid=TEST1
- Pay in 4: https://consumer-choice-lab.github.io/theReadingRoom/study4/reader.html?pid=TEST1&books=b01,b02,b03,b04,b05&cond=1
- Credit card: the same link with `cond=0`

## Conditions with a $15 order

| cond | Shown as | Paid today | Still to pay | Left in budget | Effect of returning one book |
|---|---|---|---|---|---|
| 1 | Pay in 4 | $3.75 | 3 x $3.75 in 2, 3 and 4 weeks | $11.25 | each remaining payment falls by $1 |
| 0 | Credit card | $0 | $15 in 4 weeks | $0 | $3 off the card payment, $3 back in the budget |

## Covers

`books.csv` links to each cover image. To use your own files, save small JPEGs (about 300 px wide) as `covers/b01.jpg` to `covers/b24.jpg` and set `coverSource: "files"` in `config.js`. If a cover does not load, a plain cover with the title and author is shown.

All covers start loading as soon as a page opens, and one that fails is tried once more. `preload.html` is a hidden page for the Qualtrics page before the store, so the covers are already downloaded when it opens (see `qualtrics-setup.md`).

## Unwanted book

The same book as Studies 2 and 3 (`u01`, *What Got You Here Won't Get You There*) replaces one of each participant's five chosen books, picked at random and charged at $3. The checkout page lists the five books they ordered; the mistake appears afterwards. It is the last row of `books.csv` (`role` = `unwanted`), its cover is `covers/u01.jpg`, and it never appears in the Phase 1 store. `unwantedSwap: false` in `config.js` turns it off.

## Book order

Each participant sees the 24 books in their own random order in Phase 1 (saved in `bs_order`), and their chosen books in a new random order in Phase 2 (saved in `rd_books`, with `u01` in place of the swapped book). The order stays the same if they reload.

## Data

Money fields end in `_p` as in earlier studies, but the amounts are in **cents**. `rd_chosen_return_rate` is the return rate for the four books the participant chose (main outcome). `rd_swap_dec` is K or R for the unwanted book. `rd_return_rate` covers all five. `rd_cond` is 1 or 0. New field: `rd_checkout_secs`, seconds until the pay button was pressed.

## Changing the design

All settings are in `config.js`: budget, number of books, checkout page on or off, and wording. Prices and blurbs are in `books.csv`.
