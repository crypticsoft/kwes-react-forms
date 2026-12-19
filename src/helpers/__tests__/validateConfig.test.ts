import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { validateConfig, assertValidConfig, configSchema, formatIssues, ConfigError } from '../validateConfig';

const readJson = (p: string) => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
const contact = readJson('../../../_examples/contact.json');

const base = (field: object): unknown => ({ fields: [field] });
const messages = (cfg: unknown, o?: Parameters<typeof validateConfig>[1]) => validateConfig(cfg, o).map((i) => `${i.path}: ${i.message}`);

describe('validateConfig', () => {
  it('accepts the shipped example and a legacy config', () => {
    expect(validateConfig(contact)).toEqual([]);
    expect(validateConfig(base({ type: 'text', name: 'a', label: 'A', rules: 'required|min:3' }))).toEqual([]);
  });

  it('reports a non-object and a missing/empty fields array', () => {
    expect(messages('nope')[0]).toMatch(/must be an object/);
    expect(messages({})[0]).toMatch(/^fields: "fields" is required/);
    expect(messages({ fields: [] })[0]).toMatch(/non-empty array/);
  });

  it('suggests the right property for common mistakes', () => {
    const m = messages(base({ type: 'text', name: 'a', label: 'A', isRequired: true, maxlength: 5, placeHolder: 'x' }));
    expect(m.join('\n')).toMatch(/isRequired.*Did you mean "required"/);
    expect(m.join('\n')).toMatch(/maxlength.*Did you mean "maxLength"/);
    expect(m.join('\n')).toMatch(/placeHolder.*Did you mean "placeholder"/);
  });

  it('flags property/type mismatches with the path', () => {
    const m = messages(base({ type: 'text', name: 'a', label: 'A', required: 'yes', minLength: -1, rows: 3 }));
    expect(m).toContain('fields[0].required: "required" must be true or false, got string ("yes").');
    expect(m.some((x) => x.startsWith('fields[0].minLength'))).toBe(true);
    expect(m.some((x) => x.startsWith('fields[0].rows: Unknown property "rows" on text field'))).toBe(true);
  });

  it('requires options for select/radio/checkboxGroup and string option values', () => {
    expect(messages(base({ type: 'select', name: 's', label: 'S' }))[0]).toMatch(/fields\[0\]\.options: "options" is required for select/);
    expect(messages(base({ type: 'radio', name: 'r', label: 'R', options: { A: 1 } }))[0]).toMatch(/Option "A" must map to a string/);
  });

  it('requires unique names, labels (except hidden) and valid sameAs targets', () => {
    const m = messages({ fields: [
      { type: 'text', name: 'a', label: 'A' },
      { type: 'text', name: 'a', label: '' },
      { type: 'hidden', name: 'h' },
      { type: 'password', name: 'p', label: 'P', sameAs: 'missing' },
    ] });
    expect(m.some((x) => /Duplicate field name "a"/.test(x))).toBe(true);
    expect(m.some((x) => x.startsWith('fields[1].label'))).toBe(true);
    expect(m.some((x) => x.startsWith('fields[2]'))).toBe(false);
    expect(m.some((x) => /"sameAs" refers to "missing"/.test(x))).toBe(true);
  });

  it('validates groups: size range, non-empty, unknown keys, nested field paths', () => {
    const m = messages({ fields: [{ group: [{ size: 13, field: { type: 'text', name: 'a', label: 'A' } }, { width: 6, field: { type: 'nope', name: 'b', label: 'B' } }] }] });
    expect(m.some((x) => x.startsWith('fields[0].group[0].size'))).toBe(true);
    expect(m.some((x) => /group\[1\]\.width.*Did you mean "size \(inside a group\)"/.test(x))).toBe(true);
    expect(m.some((x) => x.startsWith('fields[0].group[1].field.type: Unknown field type "nope"'))).toBe(true);
    expect(messages({ fields: [{ group: [] }] })[0]).toMatch(/non-empty array/);
  });

  it('catches a pattern the browser would silently ignore', () => {
    expect(messages(base({ type: 'tel', name: 't', label: 'T', pattern: '[0-9+()]{7,}' }))[0]).toMatch(/not a valid regular expression/);
    expect(validateConfig(base({ type: 'tel', name: 't', label: 'T', pattern: '[0-9+\\(\\)]{7,}' }))).toEqual([]);
  });

  it('allows registered custom types (and skips built-in key checks for them)', () => {
    const cfg = base({ type: 'rating', name: 'r', label: 'R', max: 5 });
    expect(messages(cfg)[0]).toMatch(/Unknown field type "rating".*fields=\{\{ rating: MyField \}\}/);
    expect(validateConfig(cfg, { customTypes: ['rating'] })).toEqual([]);
  });
});

describe('assertValidConfig / configSchema', () => {
  it('throws a ConfigError listing every problem', () => {
    try { assertValidConfig({ fields: [{ type: 'text' }] }); expect.unreachable(); } catch (e) {
      expect(e).toBeInstanceOf(ConfigError);
      expect((e as ConfigError).issues.length).toBe(2); // name + label
      expect((e as Error).message).toMatch(/Invalid form config \(2 problems\)/);
    }
  });
  it('works as a Standard Schema', async () => {
    const ok = await configSchema()['~standard'].validate(contact);
    expect(ok.issues).toBeUndefined();
    const bad = await configSchema()['~standard'].validate({ fields: [{ type: 'text' }] });
    expect(bad.issues?.[0].path).toEqual(['fields', '0', 'name']);
  });
  it('formatIssues renders one bullet per issue', () => {
    expect(formatIssues([{ path: 'a', message: 'x' }, { path: '', message: 'y' }])).toBe('  • a: x\n  • (root): y');
  });
});
