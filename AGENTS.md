# AGENTS.md

Guidance for coding agents working **on this repository**. If you are *using* the library in another project, read `skills/dynamic-forms/SKILL.md` instead.

## What this is
A React 19 form library: JSON/TS config → Tailwind-styled form using **native HTML validation**, an optional **Standard Schema** (`schema` prop), plain hooks and `FormData`. No form-state library (react-hook-form, TanStack Form…), by decision: a TanStack spike was ~25× larger (25.6 kB vs 1.1 kB gzip) and fought native validation. Do not add one without asking. User-supplied schemas go through the Standard Schema interface only (no schema library is imported for them). **Zod (`zod/mini`) is used internally, only to validate form configs**, and is a runtime dependency (external in the build).

## Commands
- `npm run check`: typecheck + lint (Oxlint) + tests + build + `verify-dist` (imports the built `dist/index.js` and fails if any export promised by `index.d.ts` is missing at runtime, checks that `entry-loader.js` keeps `react`/`react-dom`/`zod` external, and runs the standalone bundle in jsdom). Must pass before you finish.
- `npm test` (watch), `npm run test:no-watch`, `npm run typecheck`, `npm run lint`, `npm run storybook`.
- Node ≥ 22.12. TypeScript 7 (native). Vite 8, Vitest 5. Install with plain `npm install` (no `--legacy-peer-deps`).
- ESLint is intentionally absent: `typescript-eslint` doesn't support TS 7 yet. Use Oxlint.

## Map
- `vite.standalone.config.js` builds `dist/standalone/dynamic-forms.js`: a single IIFE with React, zod/mini and the CSS (injected as a `<style>`) inside. `scripts/verify-standalone.mjs` runs it in jsdom (part of `verify-dist`).
- `src/hooks/useNativeForm.ts`: the engine: native validity → schema → `onSubmit` → `onSuccess`/`onError`.
- `src/components/Form.tsx`: layout + wiring. `FieldControl.tsx`: built-in field renderers. `FieldShell.tsx`: shared label/help/error + `getNativeProps` (also the public extension API). `classes.ts`: Tailwind class strings.
- `src/helpers/normalize.ts`: legacy `rules` → native constraints, presets. `configSchema.ts`: the Zod schema of a form config (source of truth). `validateConfig.ts`: runs it and flattens issues to `{ path, message }`, plus cross-field checks (unique names, `sameAs`). `formData.ts`.
- `src/types.ts`: config types; `CustomFields` is the augmentation point for custom field types. `src/standard-schema.ts`: types-only spec copy.
- `schema/form-config.schema.json`: **generated** from the Zod schema. Never edit by hand: run `npm run build:schema` and commit (a test fails when it is stale).
- `skills/dynamic-forms/SKILL.md` (shipped to consumers), `llms.txt`, `README.md`: user docs.
- `_examples/contact.json` + `_examples/contact.schema.ts`: the one shipped example (native constraints + a Zod schema). Tests render and submit it; it is also a Storybook story.

## Rules
1. **Native first.** Express constraints as HTML attributes in the config; schemas are for what HTML can't do. Never disable native validation (`noValidate`).
2. **Uncontrolled inputs.** Values come from `FormData`. Don't add per-field React state.
3. **Tailwind classes must be complete static strings** (see `classes.ts`; never build `col-span-${n}`) or the scanner won't generate them.
4. **Every field needs a real `<label>`/`<legend>`, `name`, and `aria-invalid`/`aria-describedby` wiring** (`getNativeProps`).
5. Tests use Testing Library + `user-event`, never snapshots of markup. jsdom implements constraint validation. `getByLabelText` can be ambiguous when an option label equals a field label; pass a `selector`.
6. Keep the legacy `rules` adapter working, but write new examples/docs in native form.

## Adding a built-in field type (checklist)
1. `types.ts`: add the interface and include it in `BuiltInFieldConfig`.
2. `FieldControl.tsx`: add the `case` (or add to `INPUT_TYPES` if it's a plain `<input type>`).
3. `configSchema.ts`: add to `BUILT_IN_TYPES` and add (or extend) a `variant(...)` in `V` / `createFieldSchema`; its strict object defines the allowed keys.
4. `npm run build:schema` to regenerate the JSON Schema, and commit it.
5. Tests in `src/components/__tests__/`, a README table row, and the table in `skills/dynamic-forms/SKILL.md`.
Prefer documenting a **custom field via the registry** over adding a built-in when it is app-specific.

## Gotchas
- `pattern` is compiled with the `v` flag by browsers: unescaped `(`/`)` in a character class makes it silently invalid. `validateConfig` checks this.
- `dist/` is tracked in git and rebuilt by `npm run build` (also run by `prepare` on git-dependency installs). Review that diff.
- `react`, `react-dom` (incl. `react-dom/client`) and `zod` (incl. subpaths) must stay external in `vite.config.js` (regexes, not exact strings): an exact-string `'react-dom'` once let `react-dom/client` get bundled into `entry-loader.js` (213 kB, a second React DOM). `verify-dist` guards this.
- Lockfile hygiene: if `npm audit` lists paths outside the repo, the lockfile has phantom entries. Regenerate it.
