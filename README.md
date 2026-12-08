# Velora — New Home

HTML/CSS/JS build of the Velora homepage (hero, logo marquee, values, tools → products), made from the Figma file `Velora`.

## Run
Open `index.html` in a browser, or serve the folder (for example `npx serve .`). Smooth scrolling uses Lenis from the jsDelivr CDN; without internet the page falls back to native scroll.

## Structure
- `index.html`, `styles.css`, `main.js`, `assets/`: the ready site (desktop, 1440 design; below 1440px the page scales down).
- `source/`: what the site is built from.
  - `src/`: page template, product panel templates, styles and script
  - `build.py`: inlines SVGs, fonts and templates, and writes the site to the repo root
  - `assets/`: assets exported from Figma; `raster/`: pre-rendered WebP versions of the heavy blurred SVGs; `fonts/`: Manrope and Newsreader (embedded into `styles.css` at build time)

Rebuild: `cd source && python3 build.py`

## Notes
- Fund Accounting, Grant Management and Mission Assistant tabs are disabled until those screens are designed. To turn one on: remove `is-disabled` from its tab in `source/src/index.html`, add its copy and panel to `source/src/templates.html`, and add it to `PORDER` in `source/src/main.js`.
