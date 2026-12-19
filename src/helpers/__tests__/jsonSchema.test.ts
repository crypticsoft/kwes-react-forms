import { describe, it, expect, expectTypeOf } from 'vitest';
import * as z from 'zod/mini';
import Ajv2020 from 'ajv/dist/2020.js';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createConfigSchema } from '../configSchema';
import type { FormConfig } from '../../types';

// plain paths (jsdom's URL class isn't accepted by node:fs)
const file = join(import.meta.dirname, '../../../schema/form-config.schema.json');
const contact = JSON.parse(readFileSync(join(import.meta.dirname, '../../../_examples/contact.json'), 'utf8'));

/** The committed JSON Schema is generated from the Zod schema; regenerate with `npm run build:schema`. */
function generate() {
  const json = z.toJSONSchema(createConfigSchema(), { io: 'input', unrepresentable: 'any' });
  return {
    ...json,
    $id: 'https://example.invalid/dynamic-forms/form-config.schema.json',
    title: 'Dynamic Forms config',
    description: 'Generated from the Zod schema in src/helpers/configSchema.ts. Covers built-in field types only.',
  };
}

describe('schema/form-config.schema.json (generated from Zod)', () => {
  it('is up to date', () => {
    const next = `${JSON.stringify(generate(), null, 2)}\n`;
    if (process.env.UPDATE_SCHEMA) writeFileSync(file, next);
    expect(readFileSync(file, 'utf8'), 'run `npm run build:schema` and commit the result').toBe(next);
  });

  const validate = new Ajv2020({ allErrors: true, strict: false }).compile(JSON.parse(readFileSync(file, 'utf8')));

  it('accepts the shipped example', () => {
    expect(validate(contact), JSON.stringify(validate.errors)).toBe(true);
  });

  it('rejects mistakes (unknown keys, missing options/label/name, bad group size, unknown type)', () => {
    const bad = (field: object) => validate({ fields: [field] });
    expect(bad({ type: 'text', name: 'a', label: 'A', isRequired: true })).toBe(false);
    expect(bad({ type: 'select', name: 's', label: 'S' })).toBe(false);
    expect(bad({ type: 'text', name: 'a' })).toBe(false);
    expect(bad({ type: 'nope', name: 'a', label: 'A' })).toBe(false);
    expect(validate({ fields: [{ group: [{ size: 13, field: { type: 'text', name: 'a', label: 'A' } }] }] })).toBe(false);
    expect(bad({ type: 'hidden', name: 'h' })).toBe(true);
  });
});

describe('types', () => {
  it('the Zod schema output is assignable to the public FormConfig type', () => {
    type Parsed = z.input<ReturnType<typeof createConfigSchema>>;
    expectTypeOf<Parsed>().toExtend<FormConfig>();
  });
});
