# Fortitude Roofing — Make Safe Report Builder

A single-page, no-backend web app for filling in a "Make Safe" site report
and exporting it as a professional, text-selectable PDF. Built with plain
HTML, CSS and JavaScript only — no frameworks, no server, no database.

## Files

```
FortitudeMakeSafeReports/
│
├── index.html              Form UI + hidden print template
├── style.css                App styling + print/report layout
├── script.js                 All app logic (suppliers, uploads, signature, PDF)
├── assets/
│   └── fortitude-logo.png    Company logo (used on-screen and in the PDF)
├── README.md
```

## Running it

**Locally:** open `index.html` in a browser (Chrome, Edge or Safari
recommended for the cleanest print output). No build step, no install.

**On GitHub Pages:**
1. Create a GitHub repository and upload the *contents* of this folder
   directly into the repo root — `index.html`, `style.css`, `script.js`,
   the `assets` folder, and `README.md` should all sit at the top level
   (not nested inside another folder).
2. In the repo's **Settings → Pages**, set Source to "Deploy from a
   branch", branch `main`, folder `/ (root)`, then Save.
3. Visit the published URL — the app works the same as running it locally.

## Using the app

1. Fill in **Report For**, **Prepared By**, and add any **Suppliers** using
   the "+ Add Supplier" button (each row has a name, trade/service, and
   contact number — remove a row with the × button).
2. Complete **Site Details** and **Safety / Hazard Advice**.
3. Fill in **Point of Entry and Causation** and attach damage photos.
4. Attach **Make Safe Completion** photos once work is done.
5. Tick the **Trades Required** checklist and list any materials used from
   stock.
6. Optionally draw a signature under **Inspector Sign-Off**.
7. Use **Save Draft** / **Load Draft** to store progress in this browser
   (`localStorage` — nothing leaves the device). **Clear Form** wipes
   everything.
8. Click **Generate PDF** — this builds a print-formatted version of the
   report and opens the browser's print dialog. Choose **Save as PDF** (or
   print) for a result with selectable text, embedded photos, and correct
   A4 page breaks.

## Customising

- **Logo/branding:** replace `assets/fortitude-logo.png`, or update the
  `<img>` paths in `index.html` / `script.js` if renamed.
- **Colours:** edit the CSS variables at the top of `style.css`.
- **Fields:** each form field has a matching entry in `collectFormData()`
  and `buildPrintView()` inside `script.js` — add/remove in both places to
  keep the PDF output in sync with the form.
- **Report layout:** page order, section headings, and page breaks
  (`.rpt-page`) live entirely inside `buildPrintView()` in `script.js`.

## Notes

- All data (text, photos, signature) stays in the browser — nothing is
  uploaded anywhere.
- Drafts saved via `localStorage` are specific to one browser on one
  device.
- This app is a separate, standalone deployment from the Roof Report
  Builder — deploy it to its own repository (or a different folder/path)
  if you want both tools live at the same time.
