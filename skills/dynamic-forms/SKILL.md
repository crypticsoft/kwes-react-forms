---
name: dynamic-forms
description: Create, validate and extend forms with the dynamic-forms React library (JSON/TS config → Tailwind form using native HTML validation and an optional Standard Schema). Use when asked to build, change or debug a form in a project that depends on this package, to add a custom field type, or to generate/validate a form config.
---

# dynamic-forms

Renders a form from a config object. **Native browser validation runs first** (`required`, `minLength`, `pattern`, `type=email`…), then an optional **Standard Schema** (`schema` prop: Zod, Valibot, ArkType…). Inputs are uncontrolled; values come from `FormData`. Styling is Tailwind utility classes.

> The package is a git dependency for now: `npm install dynamic-forms@github:crypticsoft/kwes-react-forms#main` (the `dynamic-forms@` prefix is an npm alias). The docs use that name; use whatever name it is installed under (check `package.json`). `zod` (>= 4) comes along as a dependency (the config validator uses `zod/mini`).

## 1. Minimal form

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

<Form
  config={config}
  onSubmit={async (values) => {                       // values: { first_name, email, topic, message }
    const res = await fetch('/api/contact', { method: 'POST', body: JSON.stringify(values) });
    if (!res.ok) throw new Error('Could not send your message'); // shown in the form, calls onError
    return res.json();                                // passed to onSuccess as `result`
  }}
  onSuccess={(result) => router.push(`/thanks?id=${result.id}`)}
/>
```

Tailwind must scan the package: in the app's CSS entry add `@source '../node_modules/dynamic-forms/dist';` (Tailwind 4). A complete, valid config using most field types ships at `node_modules/dynamic-forms/_examples/contact.json`, with its Zod schema in `contact.schema.ts` next to it (cross-field rule, FormData normalisation, typed output): copy them as a starting point.

## 2. Config reference

Top level: `id?`, `title?`, `subTitle?`, `fields` (required), `disclaimer?` (plain text; HTML only with `<Form allowHtmlDisclaimer>`), `submission?: { button?, success?, error? }`.
`fields` is an array of fields and/or rows `{ group: [{ size?: 1-12, field }] }` (`size` = columns out of 12; below the `sm` breakpoint every field is full width).

| `type` | Renders | Notes |
|---|---|---|
| `text` `email` `password` `tel` `url` `number` `range` `date` `time` `datetime-local` `file` | `<input type=…>` | `datepicker` is a deprecated alias of `date`. `file` makes the form `multipart/form-data` |
| `hidden` | `<input type=hidden>` | no label needed; value from `defaultValue` |
| `textarea` | `<textarea>` | `rows` |
| `select` | `<select>` | **`options`** `{ "Label": "value" }`; `defaultOption: { "Select one": "" }` is the placeholder; `multiple`, `size` |
| `checkbox` | one checkbox | submits `"on"` when checked, nothing when not |
| `radio` | radio group in a `<fieldset>` | **`options`**; `required` applies to the group |
| `checkboxGroup` | checkbox group | **`options`**; several checked → array value |

Common props (all types): `name` (required, unique), `label` (required except `hidden`), `help`, `placeholder`, `className`, `defaultValue`, `disabled`, `autoComplete`.
Native constraints: `required`, `minLength`, `maxLength`, `min`, `max`, `step`, `pattern`, `multiple`, `accept`.
Cross-field: `sameAs: "password"` (value must equal that field; uses `setCustomValidity`).
`rules: "required|min:8"` is a **deprecated** kwesforms string; do not write it in new configs.

## 3. Validation: two layers, don't duplicate

1. **Declare constraints in the config** → the browser enforces them and its message is shown inline. Prefer this for required / lengths / patterns / email / numeric ranges.
2. **Add `schema` only for rules HTML can't express** (a@b.co style email, cross-field logic, async/domain rules, transforms). It runs only after native checks pass, on `FormData` values (strings; repeated names → arrays). `onSubmit` receives the schema's **output** (transforms/coercions applied). Issues map to fields by `path[0]`; an issue with no path becomes a form-level error.

```tsx
import { z } from 'zod';
const schema = z.object({ email: z.email(), age: z.coerce.number().min(18) }).passthrough();
<Form config={config} schema={schema} onSubmit={(v) => save(v)} />   // v.age is a number
```

Gotchas:
- `pattern` is anchored by the browser and compiled with the **`v` flag**: escape `( ) [ ] { } -` inside character classes (`[0-9+\\(\\)\\- ]`). An invalid pattern is silently ignored by browsers; `validateConfig` flags it.
- Schema keys must match field `name`s. Unchecked checkboxes are **absent** from the values, not `false`.
- No `onSubmit` and no `schema` → the form submits natively to `action`/`method` (default POST). With only a `schema`, it validates then submits natively.

## 4. Submit lifecycle

`onSubmit(values, event)` → may be async; button is disabled while pending; `submission.success` / `submission.error` messages are shown.
`onSuccess(result, values)` after it resolves (gets `onSubmit`'s return value). `onError(error, values)` when it throws/rejects. Neither runs on validation failure. `resetOnSuccess` clears the fields. A throwing `onSuccess` is reported with `reportError()` and does not fail the submission.
Own markup? Use the hook: `const { formProps, errors, status, reset } = useNativeForm({ schema, onSubmit, onSuccess })` and spread `formProps` on a `<form>`.

## 5. Custom field types

A custom type = a renderer registered by `type` + (optional) a TypeScript declaration. Do **not** edit the library.

```tsx
import { Form, FieldShell, getNativeProps, type FieldRenderProps, type BaseField, type CustomFields } from 'dynamic-forms';

// (a) typing: makes `{ type: 'rating', max: 5 }` valid in a FormConfig
declare module 'dynamic-forms/types' {
  interface CustomFields { rating: { type: 'rating'; max?: number } }
}

// (b) renderer
function Rating({ field, id, error }: FieldRenderProps<CustomFields['rating'] & BaseField>) {
  return (
    <FieldShell id={id} field={field} error={error}>            {/* label, help, error message */}
      <select {...getNativeProps(field, id, error)}>             {/* name, required, aria-*, data-same-as */}
        {Array.from({ length: field.max ?? 5 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
      </select>
    </FieldShell>
  );
}

// (c) register
<Form config={config} fields={{ rating: Rating }} />
```

Rules for a renderer:
- The value must reach `FormData`: render a real control with `name={field.name}`. For a non-native widget (star picker, date-range…) keep the state in the widget and mirror it into `<input type="hidden" name={field.name} value={…}>`.
- Use `getNativeProps` so `required`/`disabled`/`aria-invalid`/`sameAs` keep working; use `FieldShell` (or `labelFor={false}` for group-style controls) so label/help/error match the built-ins.
- A native `required` on a hidden input is **not** enforced by browsers. Either use a visible control, or call `input.setCustomValidity('…')` yourself.
- Registering a built-in type name (`fields={{ text: MyText }}`) overrides it everywhere.
- `fieldClasses` exports the Tailwind class strings used by the built-ins (`control`, `label`, `help`, …).

## 6. Validate configs you generate

Always validate a generated or fetched config before shipping it:

```ts
import { validateConfig, assertValidConfig } from 'dynamic-forms';
const issues = validateConfig(config, { customTypes: ['rating'] }); // [] = valid; each issue: { path, message }
assertValidConfig(config);                                           // throws ConfigError listing every problem
```

`<Form>` does this itself and throws a `ConfigError` (shown by your error boundary). Messages include the JSON path and "Did you mean…" hints (`isRequired` → `required`, `maxlength` → `maxLength`).
Editors/agents can also use the JSON Schema at `dynamic-forms/schema` (`schema/form-config.schema.json`, generated from the Zod config schema): add `"$schema": "./node_modules/dynamic-forms/schema/form-config.schema.json"` to a `.json` config for autocomplete.

## 7. Testing a form (Vitest/Jest + Testing Library)

```tsx
const user = userEvent.setup();
render(<Form config={config} onSubmit={onSubmit} />);
await user.click(screen.getByRole('button', { name: 'Submit' }));
expect(await screen.findAllByRole('alert')).not.toHaveLength(0);   // native errors render as role="alert"
await user.type(screen.getByLabelText('Email'), 'jo@example.com'); // labels are real <label for>
await waitFor(() => expect(onSubmit).toHaveBeenCalledWith({ email: 'jo@example.com' }));
```
jsdom implements constraint validation, so native `required`/`minLength`/`type=email` block submit in tests too. Prefer `getByLabelText(..., { selector: 'input[type=email]' })` when option labels repeat a field label.

## 8. Loader (no React app): script tag

```html
<div data-form-id="contact" data-location="/forms/contact.json" data-action="/api/contact"
     data-presets='[{"source":"pricing-page"}]'></div>
<script src="/node_modules/dynamic-forms/dist/standalone/dynamic-forms.js" defer></script>
```
Fetches the JSON config, validates it, mounts the form. Loader forms submit natively to `data-action` (no `onSubmit` function can be attached from HTML). `dist/standalone/dynamic-forms.js` is self-contained (React, zod/mini and the CSS are inside; no bundler, import map or `<link>`). `window.DynamicForms.mountForms(root)` mounts forms added later. Its Tailwind preflight resets apply page-wide. Bundler users can `import 'dynamic-forms/loader'` instead (≈7 kB, auto-mounts; `import { mountForms } from 'dynamic-forms/loader'` is typed): React, react-dom and zod are shared with the app and the styles come from the app's Tailwind (`@source` line), so it injects no CSS.

## Checklist before finishing

- [ ] Every field has a unique `name`; non-hidden fields have a `label`.
- [ ] Constraints are declared natively; `schema` only holds what HTML can't express.
- [ ] `validateConfig(config)` returns `[]` (or `<Form>` renders without a `ConfigError`).
- [ ] Tailwind `@source` includes the package.
- [ ] A test submits an invalid and a valid form.
