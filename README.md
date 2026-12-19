# Dynamic Forms

React 19 forms from a JSON/TypeScript config, built on what the browser already does well.

- **Native validation first**: `required`, `minLength`, `pattern`, `type="email"`… are real HTML attributes checked by the Constraint Validation API. Messages are shown inline and wired for screen readers (`aria-invalid`, `aria-describedby`, `role="alert"`).
- **Optional schema second**: pass any [Standard Schema](https://standardschema.dev) (Zod, Valibot, ArkType, hand-written) as `schema`. Your schema library is your choice; this package only depends on `zod/mini` internally, to validate form configs.
- **Plain hook, native `FormData`**: inputs are uncontrolled and no form-state library is involved. `useNativeForm` is exported if you want your own markup.
- **Tailwind CSS 4** utility classes. No Bulma, no SCSS, no kwesforms.
- **Extensible**: register your own field types by `type`; typed via module augmentation.
- **Checked configs**: every config is validated (with Zod) and reported with readable errors ("did you mean `required`?"). A JSON Schema generated from the same Zod schema is included for editors and agents.

## Install

The package is consumed as a **git dependency** for now (not published to npm). Install it under an alias so imports don't depend on the repository or package name:

```bash
npm install dynamic-forms@github:crypticsoft/kwes-react-forms#main   # or a tag / branch
```

`dynamic-forms` is just the alias used in these docs: use any name, and use the same one in imports and in the Tailwind `@source` line. The `prepare` script builds the package on install (Node >= 22.12). Requires React 18+ and Tailwind CSS 4. `zod` (>= 4) is installed automatically as a dependency; if you also use Zod for your own schemas, keep to the same major so it is deduplicated.

## Quick start

```tsx
import { Form, type FormConfig } from 'dynamic-forms';

const config: FormConfig = {
  title: 'Contact us',
  fields: [
    { group: [
      { size: 6, field: { type: 'text',  name: 'first_name', label: 'First name', required: true, minLength: 2 } },
      { size: 6, field: { type: 'email', name: 'email',      label: 'Email',      required: true } },
    ] },
    { type: 'select', name: 'topic', label: 'Topic', required: true, options: { Sales: 'sales', Support: 'support' } },
    { type: 'textarea', name: 'message', label: 'Message', required: true, minLength: 10 },
  ],
};

export const ContactForm = () => (
  <Form
    config={config}
    onSubmit={async (values) => {
      const res = await fetch('/api/contact', { method: 'POST', body: JSON.stringify(values) });
      if (!res.ok) throw new Error('Could not send your message');
      return res.json();
    }}
    onSuccess={(result) => router.push(`/thanks?id=${result.id}`)}
  />
);
```

A complete example using most field types is in [`_examples/contact.json`](./_examples/contact.json).

### Tailwind setup

Add the package to your Tailwind sources so its utilities are generated (Tailwind 4):

```css
@import 'tailwindcss';
@source '../node_modules/dynamic-forms/dist';
```

## Config

Top level: `id`, `title`, `subTitle`, `fields` (required), `disclaimer`, `submission: { button, success, error }`.

`fields` is a list of fields and/or **rows**. A row places fields side by side using `size`, the column span out of 12 (fields are full width below the `sm` breakpoint):

```json
{ "group": [
  { "size": 6, "field": { "type": "text", "name": "first_name", "label": "First name" } },
  { "size": 6, "field": { "type": "text", "name": "last_name",  "label": "Last name" } }
] }
```

### Field types

| `type` | Renders | Notes |
|---|---|---|
| `text` `email` `password` `tel` `url` `number` `range` `date` `time` `datetime-local` | `<input type=…>` | native keyboards and pickers |
| `file` | `<input type=file>` | form becomes `multipart/form-data`; `accept`, `multiple` |
| `hidden` | `<input type=hidden>` | value from `defaultValue`; no label |
| `textarea` | `<textarea>` | `rows` |
| `select` | `<select>` | `options`, `defaultOption` (placeholder), `multiple`, `size` |
| `checkbox` | one checkbox | submits `"on"` when checked, nothing when not |
| `radio` | radio group in a `<fieldset>` | `options`; `required` applies to the group |
| `checkboxGroup` | checkbox group | `options`; several checked → array value |

`options` is `{ "Label": "value" }`. `datepicker` is a deprecated alias of `date`.

### Field properties

| Property | Type | Applies to | Notes |
|---|---|---|---|
| `name` | string | all | **required**, unique; the key in submitted values |
| `label` | string | all but `hidden` | **required** |
| `help`, `placeholder`, `className`, `defaultValue`, `autoComplete` | string | all | |
| `disabled` | boolean | all | |
| `required` | boolean | all | native |
| `minLength`, `maxLength` | number | text-like, textarea | native |
| `min`, `max`, `step` | number \| string | number, range, date/time | native |
| `pattern` | string | text-like | native; see note below |
| `multiple`, `accept` | boolean, string | select, file | native |
| `sameAs` | string | text-like | must equal another field (`setCustomValidity`) |
| `rows` | number | textarea | |

**`pattern` note:** browsers anchor the pattern and compile it with the `v` flag, so characters like `( ) [ ] { } -` must be escaped inside character classes: `"[0-9+\\(\\)\\- ]{7,}"`. Browsers silently ignore an invalid pattern; `validateConfig` reports it.

## Validation

1. **Native constraints** from the config run first. The browser blocks the submit, the first invalid field is focused, and each field shows the browser's own message.
2. **`schema`** (optional) runs next, on the submitted values, for rules HTML can't express (email with a TLD, cross-field rules, async checks, transforms).

```tsx
import { z } from 'zod';

const schema = z.object({ email: z.email(), age: z.coerce.number().min(18) }).passthrough();

<Form config={config} schema={schema} onSubmit={(values) => save(values)} /> // values.age is a number
```

- Values are `FormData` entries: strings and `File`s; repeated names (checkbox groups, multi-selects) become arrays. Unchecked checkboxes are absent.
- `onSubmit` receives the schema's **output** (transforms applied).
- Schema issues are shown on the field named by `path[0]`; an issue with no path shows as a form-level error.
- Any Standard Schema works. The library bundles none for *your* values.

### Example: config + Zod schema

[`_examples/contact.json`](./_examples/contact.json) declares the native constraints; [`_examples/contact.schema.ts`](./_examples/contact.schema.ts) adds what HTML can't express. The same pair is the `ContactWithZodSchema` story.

```tsx
import { Form, type FormConfig } from 'dynamic-forms';
import contact from './contact.json';
import { contactSchema, type ContactValues } from './contact.schema';

<Form
  config={contact as FormConfig}
  schema={contactSchema}
  onSubmit={async (values: ContactValues) => { await api.sendContact(values); }}
/>
```

```ts
// contact.schema.ts (excerpt)
export const contactSchema = z.object({
  email: z.email('Enter a valid email address, like name@example.com'), // stricter than <input type=email>
  contact_via: z.enum(['email', 'phone']),
  phone: z.string(),                                                    // '' when left empty
  interests: z.preprocess((v) => (v === undefined ? [] : Array.isArray(v) ? v : [v]), z.array(z.enum(['news', 'events']))),
  terms: z.literal('on').transform(() => true as const),                // checkbox "on" → true
  /* … */
}).refine((v) => v.contact_via !== 'phone' || v.phone.trim() !== '', {  // cross-field rule
  path: ['phone'], message: 'Add a phone number so we can call you',
});
```

What each layer does here:

| Layer | Catches |
|---|---|
| Native (from `contact.json`) | empty required fields, `first_name` shorter than 2, message shorter than 10, `phone` pattern, the unchecked terms box |
| Zod schema | `a@b` (valid for the browser, no real domain), "Phone" chosen but no phone number |
| Zod output | `interests` always an array, `terms` is `true`, so `onSubmit` receives `ContactValues` |

## Submitting

```tsx
<Form
  config={config}
  onSubmit={async (values) => { /* may be async; throw to fail */ return result; }}
  onSuccess={(result, values) => { /* after onSubmit resolves; gets its return value */ }}
  onError={(error, values) => { /* onSubmit threw/rejected */ }}
  resetOnSuccess
/>
```

- While `onSubmit` is pending the button is disabled; `submission.success` / `submission.error` are shown afterwards.
- Neither `onSuccess` nor `onError` runs when validation fails: nothing was submitted.
- A throwing `onSuccess` doesn't fail the submission; it is reported with `reportError()` (the window `error` event).
- With no `onSubmit`, the form submits natively to `action` / `method` (default `POST`) after validation passes.

### Your own markup: `useNativeForm`

```tsx
const { formProps, errors, status, reset } = useNativeForm({ schema, onSubmit, onSuccess });
return <form {...formProps}>…<input name="email" required />{errors.email}…</form>;
```

## Presets

`presets` sets default values by field name: `<Form presets={{ source: 'pricing-page' }} />` or `[{ "source": "pricing-page" }]`.

## Custom field types

Register a renderer by `type`. The built-in fields use the same pieces, so custom fields look and behave the same.

```tsx
import { Form, FieldShell, getNativeProps, type FieldRenderProps, type BaseField, type CustomFields } from 'dynamic-forms';

// 1. Typing: allow { type: 'rating' } in a FormConfig (optional but recommended)
declare module 'dynamic-forms/types' {
  interface CustomFields { rating: { type: 'rating'; max?: number } }
}

// 2. Renderer
function Rating({ field, id, error }: FieldRenderProps<CustomFields['rating'] & BaseField>) {
  return (
    <FieldShell id={id} field={field} error={error}>
      <select {...getNativeProps(field, id, error)}>
        {Array.from({ length: field.max ?? 5 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
      </select>
    </FieldShell>
  );
}

// 3. Register
<Form config={config} fields={{ rating: Rating }} />
```

- Render a real control with `name={field.name}` so the value reaches `FormData`. For a non-native widget, keep its state locally and mirror it into `<input type="hidden" name={field.name} value=… />`. Browsers don't enforce `required` on hidden inputs; use a visible control or call `setCustomValidity` yourself.
- `getNativeProps(field, id, error)` returns `id`, `name`, `required`, `disabled`, `autoComplete`, `aria-invalid`, `aria-describedby` and the `sameAs` hook. `FieldShell` renders the label, help text and error message (`labelFor={false}` for group-style controls).
- A registered name that matches a built-in type (`fields={{ select: MyCombobox }}`) overrides it.
- `fieldClasses` exports the Tailwind class strings the built-ins use.
- An unregistered type fails validation with a message that shows how to register it.

## Validating configs

`<Form>` validates its config (with a Zod schema, `src/helpers/configSchema.ts`) and throws a `ConfigError` that lists every problem (your error boundary shows it):

```
Invalid form config (2 problems):
  • fields[0].isRequired: Unknown property "isRequired" on text field "email". Did you mean "required"? Allowed: type, name, label, …
  • fields[1].options: "options" is required for select: an object of { "Label": "value" }.
```

Use it directly for generated or fetched configs:

```ts
import { validateConfig, assertValidConfig, configSchema } from 'dynamic-forms';

validateConfig(config, { customTypes: ['rating'] }); // → [{ path, message }], empty = valid
assertValidConfig(config);                           // throws ConfigError
configSchema()['~standard'].validate(config);        // as a Standard Schema
```

It checks required properties, types, unknown properties (with suggestions), duplicate names, option shapes, group sizes, `sameAs` targets and `pattern` validity.

For editors and tools there is a JSON Schema at `schema/form-config.schema.json` (import path `dynamic-forms/schema`). It is **generated from the Zod schema** (`npm run build:schema`), and a test fails if the committed file is stale:

```json
{ "$schema": "./node_modules/dynamic-forms/schema/form-config.schema.json", "fields": [ … ] }
```

The JSON Schema covers built-in types only; the TypeScript validator also understands registered custom types.

## Script-tag loader (no bundler)

For pages without a build step, use the **self-contained bundle**: React, `react-dom`, `zod/mini` and the Tailwind CSS are all inside one file (~280 kB, ~88 kB gzip). No import map, no `<link>`.

```html
<div data-form-id="contact"
     data-location="/forms/contact.json"
     data-action="/api/contact"
     data-presets='[{"source":"pricing-page"}]'></div>

<script src="/node_modules/dynamic-forms/dist/standalone/dynamic-forms.js" defer></script>
```

It fetches the config, validates it (a bad config renders the error list in place of the form), applies presets and mounts the form into every `[data-form-id]` element. Loader forms submit natively to `data-action` after validation. `data-allow-html="true"` renders the config's `disclaimer` as HTML; only enable it for configs you control.

Forms added later (e.g. after an AJAX navigation) can be mounted explicitly:

```js
window.DynamicForms.mountForms(document.querySelector('#new-content')); // returns how many it mounted
```

The styles are injected as one `<style data-dynamic-forms>` tag and the page's own CSS keeps working, but Tailwind's preflight reset (`box-sizing`, `margin: 0`, …) in that tag applies page-wide. If that matters, use the module loader below, which uses your own Tailwind.

## Module loader (with a bundler)

If your app already has a bundler, use the **module loader** instead of the standalone script. It is the same mount logic (`[data-form-id]` elements, `data-*` options, native submit to `data-action`) but tiny (~7 kB): `react`, `react-dom/client` and `zod/mini` are imports that **your bundler resolves**, so there is exactly one copy of React on the page and it uses your React version.

```ts
import 'dynamic-forms/loader';                      // side effect: mounts every [data-form-id] on DOMContentLoaded (or right away if the DOM is ready)
// or, to mount forms added later:
import { mountForms } from 'dynamic-forms/loader';  // typed: (root?: ParentNode) => number
mountForms(document.querySelector('#new-content')!);
```

```html
<div data-form-id="contact" data-location="/forms/contact.json" data-action="/api/contact"></div>
```

- **Styles come from your Tailwind**, not from the loader: add the `@source '../node_modules/dynamic-forms/dist';` line from [Tailwind setup](#tailwind-setup) and the utilities used by the form are generated with the rest of your CSS (and honour your theme and preflight). The module loader injects no CSS and ships no stylesheet you need to link.
- **Requirements:** React 18+ (React 19 recommended), `zod` >= 4 (installed with the package), a bundler that resolves bare imports (Vite, webpack, esbuild, Next.js…).
- Without a bundler, use the standalone script above. With a bundler **and** React components, prefer `<Form>` directly. The loader is for mounting forms from server-rendered or CMS-authored HTML.

| | Standalone script | Module loader |
|---|---|---|
| Entry | `dynamic-forms/standalone` | `dynamic-forms/loader` |
| Needs a bundler | no | yes |
| Size | ~284 kB (~88 kB gzip), everything inside | ~7 kB, React/zod shared with your app |
| CSS | injected `<style>`, includes Tailwind preflight (page-wide) | your Tailwind |
| React version | bundled 19 | yours (18+) |
| Global | `window.DynamicForms.mountForms` | `import { mountForms }` |

## Migrating from the kwesforms version

- No kwesforms script, `mode=test` or `novalidate` attributes. The library validates in the browser and no longer talks to kwes.io.
- `rules: "required|min:8|same:password"` still works (converted to native constraints) but is deprecated: write `required`, `minLength`, `sameAs`.
- `handler` → `onSubmit` (now `(values, event)`), `data` → `config`, `datepicker` → `date`. `id` is ignored.
- `disclaimer` is plain text unless `allowHtmlDisclaimer` is set.
- Styling moved from Bulma/SCSS to Tailwind. Remove the Bulma stylesheet and add the `@source` line above.

## Development

```bash
npm install          # Node >= 22.12
npm run check        # typecheck + lint (Oxlint) + tests + build
npm run build:schema # regenerate schema/form-config.schema.json after changing configSchema.ts
npm run storybook    # stories in src/stories
```

Contributors and coding agents: see [AGENTS.md](./AGENTS.md). Agents *using* the library: see [skills/dynamic-forms/SKILL.md](./skills/dynamic-forms/SKILL.md) and [llms.txt](./llms.txt).
