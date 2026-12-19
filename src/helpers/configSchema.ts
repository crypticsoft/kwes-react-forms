import * as z from 'zod/mini';

/**
 * The form-config schema, written with Zod (mini build: small, tree-shakeable, implements Standard Schema).
 * It is the single source of truth for validation AND for `schema/form-config.schema.json`.
 * Run it through `validateConfig` (validateConfig.ts) to get flat, readable issues.
 */

export const INPUT_TYPES = ['text', 'email', 'password', 'tel', 'url', 'number', 'range', 'date', 'time', 'datetime-local', 'file', 'datepicker'] as const;
export const BUILT_IN_TYPES = [...INPUT_TYPES, 'hidden', 'textarea', 'select', 'checkbox', 'radio', 'checkboxGroup'] as const;
export const FORM_KEYS = ['id', 'title', 'subTitle', 'fields', 'disclaimer', 'submission'] as const;
export const SUBMISSION_KEYS = ['button', 'success', 'error'] as const;

/** Separates several messages produced by one issue (split back into issues by validateConfig). */
export const MULTI = '\u0000';

export const typeOf = (v: unknown) => (v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v);
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Browsers anchor `pattern` and compile it with the `v` flag; an invalid one is silently ignored. */
export function isValidPattern(pattern: string): boolean {
  try { return new RegExp(`^(?:${pattern})$`, 'v') instanceof RegExp; } catch { return false; }
}

/** Common mistakes (from habit or from other form libraries) → the property this library uses. */
const ALIASES: Record<string, string> = {
  isrequired: 'required', mandatory: 'required', placeholdertext: 'placeholder', helptext: 'help', description: 'help', hint: 'help',
  default: 'defaultValue', value: 'defaultValue', initialvalue: 'defaultValue', choices: 'options', items: 'options', values: 'options',
  maxlength: 'maxLength', minlength: 'minLength', regex: 'pattern', validation: 'required / pattern / minLength (or a `schema`)',
  width: 'size (inside a group)', cols: 'size (inside a group)', col: 'size (inside a group)', title: 'label', text: 'label', id: 'name',
};

export function suggest(key: string, allowed: readonly string[]): string {
  const lower = key.toLowerCase();
  const hint = allowed.find((k) => k.toLowerCase() === lower) ?? ALIASES[lower];
  return hint ? ` Did you mean "${hint}"?` : '';
}

/** One message per unknown key; `where` describes the object (e.g. `text field "email"`). */
const unknownKeys = (allowed: readonly string[], where: (obj: Record<string, unknown>) => string) =>
  (iss: { code: string; keys?: string[]; input?: unknown }) =>
    iss.code === 'unrecognized_keys'
      ? (iss.keys ?? []).map((k) => `Unknown property "${k}" on ${where(isObj(iss.input) ? iss.input : {})}.${suggest(k, allowed)} Allowed: ${allowed.join(', ')}.`).join(MULTI)
      : undefined;

// ---- property schemas -------------------------------------------------------------------------------------------
const optStr = (key: string) => z.optional(z.string({ error: (i) => `"${key}" must be a string, got ${typeOf(i.input)}.` }));
const optBool = (key: string) => z.optional(z.boolean({
  error: (i) => `"${key}" must be true or false, got ${typeOf(i.input)}${typeof i.input === 'string' ? ` ("${i.input}")` : ''}.`,
}));
const optCount = (key: string) => {
  const error = `"${key}" must be a non-negative whole number.`;
  return z.optional(z.int({ error }).check(z.gte(0, { error })));
};
const optNumOrStr = (key: string) => z.optional(z.union([z.number(), z.string()], { error: (i) => `"${key}" must be a number or a string (e.g. a date), got ${typeOf(i.input)}.` }));

const name = z.string({
  error: (i) => i.input === undefined
    ? 'Field "name" is required: a non-empty string (it becomes the key in the submitted values).'
    : `Field "name" must be a non-empty string, got ${typeOf(i.input)}.`,
}).check(z.minLength(1, { error: 'Field "name" is required: a non-empty string (it becomes the key in the submitted values).' }));

const labelMsg = 'Field "label" is required: a non-empty string (it labels the control for screen readers).';
const label = z.string({ error: (i) => (i.input === undefined ? labelMsg : `Field "label" must be a string, got ${typeOf(i.input)}.`) })
  .check(z.refine((s) => s.trim() !== '', { error: labelMsg }));

const pattern = z.optional(z.string({ error: (i) => `"pattern" must be a string, got ${typeOf(i.input)}.` }).check(
  z.refine(isValidPattern, { error: (i) => `"pattern" is not a valid regular expression (the browser anchors and compiles it with the "v" flag): ${String(i.input)}` }),
));

/** Properties every field type accepts. `label` is added per type (optional for hidden). */
const common = {
  type: z.string(), // replaced per variant
  name,
  help: optStr('help'), placeholder: optStr('placeholder'), className: optStr('className'), defaultValue: optStr('defaultValue'),
  autoComplete: optStr('autoComplete'), rules: optStr('rules'), accept: optStr('accept'), sameAs: optStr('sameAs'),
  disabled: optBool('disabled'), required: optBool('required'), multiple: optBool('multiple'),
  minLength: optCount('minLength'), maxLength: optCount('maxLength'),
  min: optNumOrStr('min'), max: optNumOrStr('max'), step: optNumOrStr('step'),
  pattern,
};

const optionsSchema = (type: string) => {
  const msg = `"options" is required for ${type}: an object of { "Label": "value" }.`;
  return z.record(z.string(), z.string({ error: (i) => `Option value must be a string, got ${typeOf(i.input)}.` }), {
    error: (i) => (i.input === undefined ? msg : `"options" must be an object of { "Label": "value" }, got ${typeOf(i.input)}.`),
  }).check(z.refine((o) => Object.keys(o).length > 0, { error: msg }));
};

const defaultOption = z.optional(z.record(z.string(), z.string(), { error: '"defaultOption" must be a single-entry object like { "Select one": "" }.' })
  .check(z.refine((o) => Object.keys(o).length === 1, { error: '"defaultOption" must be a single-entry object like { "Select one": "" }.' })));

const describeAny = (o: Record<string, unknown>) => `${typeof o.type === 'string' ? o.type : ''} field${typeof o.name === 'string' ? ` "${o.name}"` : ''}`.trim();

/** Builds `{ shape, keys }` for a variant, keeping the allowed-key list next to the shape. */
function variant<T extends z.ZodMiniType, S extends Record<string, z.ZodMiniType>>(type: T, extra: S, labelSchema: z.ZodMiniType = label) {
  const { type: _t, name: _n, ...rest } = common;
  const shape = { type, name: common.name, label: labelSchema, ...rest, ...extra } as const;
  const keys = Object.keys(shape);
  void _t; void _n;
  return { shape, keys, schema: z.strictObject(shape, { error: unknownKeys(keys, describeAny) }) };
}

const typeErr = (allowed: readonly string[]) => ({ error: (i: { input?: unknown }) => (i.input === undefined ? `Field "type" is required. One of: ${allowed.join(', ')}.` : `Unknown field type "${String(i.input)}". Built-in types: ${BUILT_IN_TYPES.join(', ')}.`) });

const V = {
  input: variant(z.enum(INPUT_TYPES, typeErr(BUILT_IN_TYPES)), {}),
  hidden: variant(z.literal('hidden'), {}, z.optional(z.string())),
  textarea: variant(z.literal('textarea'), { rows: optCount('rows') }),
  select: variant(z.literal('select'), { options: optionsSchema('select'), defaultOption, size: optCount('size') }),
  checkbox: variant(z.literal('checkbox'), {}),
  options: variant(z.enum(['radio', 'checkboxGroup'], typeErr(BUILT_IN_TYPES)), { options: optionsSchema('radio/checkboxGroup') }),
};

/** Allowed keys per field type (exported for docs/tests). */
export const FIELD_KEYS = {
  input: V.input.keys, hidden: V.hidden.keys, textarea: V.textarea.keys, select: V.select.keys, checkbox: V.checkbox.keys, options: V.options.keys,
} as const;

export interface CreateOptions {
  /** Field types you have registered with `<Form fields={…}>`. Their built-in property checks are skipped. */
  customTypes?: readonly string[];
}

/** Builds the field schema (a discriminated union on `type`). */
export function createFieldSchema(options: CreateOptions = {}) {
  // registering a renderer for a built-in type overrides how it renders, not how its config is validated
  const customTypes = (options.customTypes ?? []).filter((t) => !(BUILT_IN_TYPES as readonly string[]).includes(t));
  const variants: z.ZodMiniObject[] = [V.input.schema, V.hidden.schema, V.textarea.schema, V.select.schema, V.checkbox.schema, V.options.schema] as never;
  if (customTypes.length) {
    variants.push(z.looseObject({ ...common, label, type: z.enum(customTypes as [string, ...string[]]) }) as never);
  }
  const knownTypes = [...BUILT_IN_TYPES, ...customTypes];
  return z.discriminatedUnion('type', variants as never, {
    error: (i) => {
      if (i.code !== 'invalid_union') return undefined;
      const t = isObj(i.input) ? i.input.type : undefined;
      if (typeof t !== 'string') return `Field "type" is required. One of: ${knownTypes.join(', ')}.`;
      return `Unknown field type "${t}". Built-in types: ${BUILT_IN_TYPES.join(', ')}. For a custom type, register a renderer with <Form fields={{ ${t}: MyField }} />.`;
    },
  });
}

/** Builds the whole-config schema. */
export function createConfigSchema(options: CreateOptions = {}) {
  const field = createFieldSchema(options);
  const groupItem = z.strictObject({
    size: z.optional(z.int({ error: '"size" is the column span out of 12: a whole number from 1 to 12.' }).check(
      z.gte(1, { error: '"size" is the column span out of 12: a whole number from 1 to 12.' }),
      z.lte(12, { error: '"size" is the column span out of 12: a whole number from 1 to 12.' }),
    )),
    field,
  }, { error: unknownKeys(['field', 'size'], () => 'a group item') });

  const groupMsg = '"group" must be a non-empty array of { "field": {...}, "size": 6 }.';
  const group = z.strictObject({
    group: z.array(groupItem, { error: groupMsg }).check(z.minLength(1, { error: groupMsg })),
  }, { error: unknownKeys(['group'], () => 'a group row') });

  const fieldsMsg = '"fields" is required: a non-empty array of fields and/or { "group": [...] } rows.';
  return z.strictObject({
    id: optStr('id'), title: optStr('title'), subTitle: optStr('subTitle'), disclaimer: optStr('disclaimer'),
    submission: z.optional(z.strictObject({
      button: optStr('button'), success: optStr('success'), error: optStr('error'),
    }, { error: unknownKeys(SUBMISSION_KEYS, () => 'submission') })),
    fields: z.array(z.union([group, field]), { error: fieldsMsg }).check(z.minLength(1, { error: fieldsMsg })),
  }, {
    error: (i) => {
      if (i.code === 'invalid_type') return `Form config must be an object, got ${typeOf(i.input)}.`;
      return unknownKeys(FORM_KEYS, () => 'the form')(i as never);
    },
  });
}

export type ConfigSchema = ReturnType<typeof createConfigSchema>;
