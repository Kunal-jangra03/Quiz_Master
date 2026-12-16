# Quiz Site – Refactor Phase 1

## Scope preserved

This pass is limited to presentation and stylesheet organization. No backend routes, controllers, database schemas, authentication flows, Redux business state, API contracts, grading rules, test lifecycle logic, or user-facing feature flows were intentionally changed.

## Completed in this pass

- Introduced a centralized premium analytics palette: charcoal/navy surfaces with emerald accents.
- Preserved the existing light/dark theme toggle and local theme persistence.
- Moved global base styling out of `src/index.css` into `src/styles/base.css`.
- Moved reusable glass and chart presentation rules into `src/styles/effects.css`.
- Added theme-aware CSS variables for backgrounds, text, borders, focus rings, chart gridlines, chart labels, and chart tooltips.
- Updated the Tailwind theme so existing indigo utility classes resolve to the emerald brand palette and dark slate surfaces use the new charcoal palette.
- Removed chart tooltip style objects and hardcoded chart label/grid colors from the student dashboard and result chart; those styles now use CSS classes and theme variables.
- Added dark-surface styling to the results chart and answer-review panels.

## Important remaining work

The current application has no JSX `style` props, but it does use Tailwind utility classes directly in JSX. A complete conversion of all those utility declarations into CSS Modules or page/component stylesheets is a separate, larger migration. This phase does **not** claim that all JSX utility classes have been extracted. They remain in place to avoid a risky bulk transformation that could alter responsive layouts, hover/focus states, conditional styles, or exam-screen behaviour.

The next safe phase is to migrate shared components first (Navbar, Sidebar, Modal, buttons, cards, forms), then each page into scoped stylesheets, validating each page before moving on.

## Validation

- Parsed all 44 source `.js` / `.jsx` files plus the Tailwind config with the TypeScript parser: no syntax diagnostics.
- Confirmed there are no JSX `style` or Recharts `contentStyle` props remaining in `src`.
- A full Vite production build and backend Jest suite were not run: dependency installation did not complete in the available environment. Run `npm ci && npm run build` in `frontend`, and `npm ci && npm test` in `backend` before deployment.

## Environment files

Actual `.env` files are intentionally excluded from this archive. Use the supplied `.env.example` files and populate local secrets separately. Never commit real environment files.
