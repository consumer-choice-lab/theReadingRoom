# Study 4: Qualtrics setup

If a survey uses the **Simple** layout (Look & feel, Layout), name every field below with `__js_` in front (e.g. `__js_bs_items`) and use that name when piping. The code adds the prefix by itself. In the other layouts use the plain names.

## Phase 1

**Survey Flow, top:** Embedded Data, values left blank:

```
PROLIFIC_PID
bs_pid bs_rid bs_items bs_n bs_total_p bs_left_p bs_budget_p bs_order bs_views bs_secs bs_log bs_titles bs_list_html
bs_b1_id bs_b1_title bs_b1_author bs_b1_cover bs_b2_id bs_b2_title bs_b2_author bs_b2_cover bs_b3_id bs_b3_title bs_b3_author bs_b3_cover bs_b4_id bs_b4_title bs_b4_author bs_b4_cover bs_b5_id bs_b5_title bs_b5_author bs_b5_cover
```

**Load the covers early.** On the page just before the store (e.g. the instructions), add this to a Text / Graphic question in HTML view. It is invisible and downloads the covers while participants read:

```html
<iframe src="https://consumer-choice-lab.github.io/theReadingRoom/study4/preload.html" style="position:absolute;width:1px;height:1px;border:0;opacity:0" tabindex="-1" aria-hidden="true" title=""></iframe>
```

**Store question** (Text / Graphic, alone on its page), HTML view:

```html
<iframe src="https://consumer-choice-lab.github.io/theReadingRoom/study4/?pid=${e://Field/PROLIFIC_PID}&rid=${e://Field/ResponseID}"
        style="width:100%;height:900px;border:0;border-radius:8px" title="The Reading Room"></iframe>
```

**Store question**, JavaScript (delete what is there first):

```javascript
Qualtrics.SurveyEngine.addOnload(function () {
  var q = this;
  var STORE_ORIGIN = "https://consumer-choice-lab.github.io";
  var FIELDS = "bs_pid bs_rid bs_items bs_n bs_total_p bs_left_p bs_budget_p bs_order bs_views bs_secs bs_log bs_titles bs_list_html bs_b1_id bs_b1_title bs_b1_author bs_b1_cover bs_b2_id bs_b2_title bs_b2_author bs_b2_cover bs_b3_id bs_b3_title bs_b3_author bs_b3_cover bs_b4_id bs_b4_title bs_b4_author bs_b4_cover bs_b5_id bs_b5_title bs_b5_author bs_b5_cover".split(" ");
  var saved = false;

  // Participants can't move on until the page has sent their data.
  try { q.hideNextButton(); } catch (e) {}

  function setField(name, value) {
    // Classic, Flat and Modern layouts
    try { Qualtrics.SurveyEngine.setEmbeddedData(name, value); } catch (e) {}
    // Simple layout: saves to the field "__js_" + name
    try { if (Qualtrics.SurveyEngine.setJSEmbeddedData) Qualtrics.SurveyEngine.setJSEmbeddedData(name, value); } catch (e) {}
  }

  function onMessage(event) {
    if (event.origin !== STORE_ORIGIN) return;
    var d = event.data;
    if (!d || d.type !== "readingroom-complete" || !d.payload || saved) return;
    saved = true;                                  // the page sends the message several times
    FIELDS.forEach(function (k) {
      if (d.payload[k] !== undefined) setField(k, String(d.payload[k]));
    });
    try { q.showNextButton(); } catch (e) {}
  }

  window.addEventListener("message", onMessage);
  Qualtrics.SurveyEngine.addOnUnload(function () {
    window.removeEventListener("message", onMessage);
  });
});
```

**"Your books" page** (optional, in a later block):

```html
<iframe src="https://consumer-choice-lab.github.io/theReadingRoom/study4/chosen.html?books=${e://Field/bs_items}"
        style="width:100%;height:620px;border:0" title="Your books"></iframe>
```

## Phase 2

**Survey Flow, in this order:**

1. Contact authenticator matched on Prolific ID, which loads `bs_items` from Phase 1.
2. Randomizer, evenly presented, with one Embedded Data element per condition:
   - `cond` = `1`: Pay in 4
   - `cond` = `0`: credit card, due in 4 weeks (the Studies 2 and 3 comparison)
3. Embedded Data, values left blank:

```
rd_pid rd_cond rd_cond_label rd_books rd_keeps rd_returns rd_n_books rd_n_returned rd_return_rate rd_chosen_n rd_chosen_returned rd_chosen_return_rate rd_swap_pos rd_swap_out rd_swap_in rd_swap_p rd_swap_dec rd_order_p rd_kept_p rd_returned_p rd_plan rd_paid_p rd_refund_p rd_due_p rd_budget_left_p rd_secs rd_seq rd_total rd_declog rd_confirm_secs rd_checkout_secs cond_match
```

**Load the covers early**, on the page just before the order question:

```html
<iframe src="https://consumer-choice-lab.github.io/theReadingRoom/study4/preload.html?books=${e://Field/bs_items}" style="position:absolute;width:1px;height:1px;border:0;opacity:0" tabindex="-1" aria-hidden="true" title=""></iframe>
```

**Order question** (alone on its page), HTML view:

```html
<iframe src="https://consumer-choice-lab.github.io/theReadingRoom/study4/reader.html?pid=${e://Field/PROLIFIC_PID}&rid=${e://Field/ResponseID}&books=${e://Field/bs_items}&cond=${e://Field/cond}&minsecs=60"
        style="width:100%;height:1000px;border:0;border-radius:8px" title="Your order"></iframe>
```

`minsecs=60` is the minimum total time with the descriptions before the order can be confirmed.

**Order question**, JavaScript:

```javascript
Qualtrics.SurveyEngine.addOnload(function () {
  var q = this;
  var STORE_ORIGIN = "https://consumer-choice-lab.github.io";
  var ASSIGNED = "${e://Field/cond}";            // condition from the Randomizer
  var FIELDS = "rd_pid rd_cond rd_cond_label rd_books rd_keeps rd_returns rd_n_books rd_n_returned rd_return_rate rd_chosen_n rd_chosen_returned rd_chosen_return_rate rd_swap_pos rd_swap_out rd_swap_in rd_swap_p rd_swap_dec rd_order_p rd_kept_p rd_returned_p rd_plan rd_paid_p rd_refund_p rd_due_p rd_budget_left_p rd_secs rd_seq rd_total rd_declog rd_confirm_secs rd_checkout_secs".split(" ");
  var saved = false;

  // Participants can't move on until the page has sent their data.
  try { q.hideNextButton(); } catch (e) {}

  function setField(name, value) {
    // Classic, Flat and Modern layouts
    try { Qualtrics.SurveyEngine.setEmbeddedData(name, value); } catch (e) {}
    // Simple layout: saves to the field "__js_" + name
    try { if (Qualtrics.SurveyEngine.setJSEmbeddedData) Qualtrics.SurveyEngine.setJSEmbeddedData(name, value); } catch (e) {}
  }

  function onMessage(event) {
    if (event.origin !== STORE_ORIGIN) return;
    var d = event.data;
    if (!d || d.type !== "readingroom-reader-complete" || !d.payload || saved) return;
    saved = true;                                  // the page sends the message several times
    FIELDS.forEach(function (k) {
      if (d.payload[k] !== undefined) setField(k, String(d.payload[k]));
    });
    setField("cond_match", String(d.payload.rd_cond) === ASSIGNED ? "1" : "0");
    try { q.showNextButton(); } catch (e) {}
  }

  window.addEventListener("message", onMessage);
  Qualtrics.SurveyEngine.addOnUnload(function () {
    window.removeEventListener("message", onMessage);
  });
});
```

## Before launch

Preview each phase once per condition, then check in Data & Analysis that `bs_items`, `bs_total_p` (1500), `rd_chosen_return_rate`, `rd_swap_dec`, `rd_keeps` and `cond_match` (1) are filled in.
