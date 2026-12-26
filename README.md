# ScientificCalculator

A production-quality, browser-based advanced scientific calculator and mathematical computing platform — clean, lightweight and ready to deploy on **Vercel**.

**No accounts, no backend:** this is a fully frontend-only app. All session data (history, memory, settings, active tool) lives in `sessionStorage` and is erased when the tab closes. To continue in a new tab, use **Session link** in the app top bar (or Settings) — it copies a link (`#app?session=…`) encoding the current session; opening it restores the session there. Links carry the latest 50 history entries. Run with `npm run dev` (or `npm run dev:full`, now an alias for the same frontend-only dev server).

Features: scientific calculator (DEG/RAD trig, hyperbolic, logs, powers/roots, factorial, combinatorics, memory, live preview, keyboard input), interactive graphing (Cartesian / parametric / polar, pan & zoom, numerical roots/extrema/derivative/integral), matrix calculator (add/subtract/multiply, transpose, determinant, inverse, trace, rank, powers, LU, RREF, eigenvalues, linear systems), equation solver (linear, quadratic incl. complex roots, polynomial, systems, bisection / Newton–Raphson / secant), statistics (descriptive stats, regression & correlation, binomial/normal/Z-score, charts, CSV import), number systems (binary/octal/decimal/hex + bitwise), unit converter (10 categories), engineering tools (Ohm's law, physics, geometry, complex numbers), session-scoped history & preferences with shareable session links, dark/light themes, fully responsive.

## Tech stack

React 18 + Vite (ES modules), custom CSS design system (no heavy UI framework), `lucide-react` icons. Expressions are evaluated by a safe recursive-descent parser in `src/lib/mathEngine.js` — **never `eval()`**. Each tool page is lazy-loaded (`React.lazy`) and vendor code is split into its own chunk, keeping the initial Vercel payload small. State is React props + `sessionStorage` persistence (erased on tab close); no backend is required.

## Run locally

```bash
npm install
npm run dev        # http://localhost:5173
```

## Commands

```bash
npm run dev        # development server
npm run build      # production build → dist/
npm run preview    # preview production build
npm test           # Vitest engine tests
```

## Deploy to Vercel

1. Push the `ScientificCalculator/` folder to a GitHub repo (this folder is the project root).
2. In Vercel: **Add New → Project → Import repo**. Framework preset **Vite** is auto-detected (`vercel.json` is also included: build `npm run build`, output `dist`, SPA rewrite).
3. Deploy — no environment variables needed.

Or with the CLI from this folder: `npx vercel --prod`

## Project structure

```
ScientificCalculator/
├── public/favicon.svg
├── index.html
├── vite.config.js / vercel.json / package.json
├── src/
│   ├── main.jsx · App.jsx        (shell: topbar, collapsible sidebar, footer, modals)
│   ├── styles/global.css
│   ├── lib/                      (pure engines, no UI)
│   │   ├── mathEngine.js         (safe parser, DEG/RAD, formatting)
│   │   ├── graphEngine.js · matrixEngine.js · equationEngine.js
│   │   ├── statisticsEngine.js · unitEngine.js · numberEngine.js
│   │   ├── engineeringEngine.js · storage.js
│   └── pages/                    (lazy-loaded tools)
│       ├── Scientific.jsx · Graphing.jsx · Matrix.jsx · Equations.jsx
│       ├── Statistics.jsx · NumberSystems.jsx · Units.jsx
│       └── Engineering.jsx · History.jsx · Settings.jsx
└── tests/engines.test.js
```

## Mathematical notes & known limitations

- Trig respects DEG/RAD everywhere; inverse trig returns values in the selected unit.
- `%` is the modulo operator (e.g. `100 % 15 = 10`). Factorial accepts non-integers via the Lanczos gamma approximation; integer factorials are capped at 170! to avoid overflow.
- Graph roots/extrema and polynomial roots are **numerical approximations** (bisection refinement / Durand–Kerner) and are labelled as such.
- Eigenvalues are implemented for 2×2 matrices; LU decomposition uses partial pivoting by magnitude check and reports zero pivots.
- Number-system conversion uses safe-integer range; bitwise ops are signed 32-bit.
- Complex support is in the Engineering tool (real arithmetic in the main expression parser).

## Future enhancements

- Symbolic algebra (factor/expand/differentiate symbolically), 3D graphing, implicit-curve plotting, saved-memory registers (multiple slots), shareable expression links.
