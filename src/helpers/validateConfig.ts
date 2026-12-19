import * as z from 'zod/mini';
import type { FormConfig, StandardSchemaV1 } from '../types';
import { createConfigSchema, MULTI, typeOf, type ConfigSchema, type CreateOptions } from './configSchema';

export { BUILT_IN_TYPES, FIELD_KEYS, FORM_KEYS, SUBMISSION_KEYS, createConfigSchema } from './configSchema';

export interface ConfigIssue {
  /** e.g. `fields[2].options` or `fields[0].group[1].field.name` */
  path: string;
  message: string;
}

export type ValidateOptions = CreateOptions;

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

const toPath = (segments: readonly PropertyKey[]) =>
  segments.reduce<string>((acc, s) => (typeof s === 'number' ? `${acc}[${s}]` : acc ? `${acc}.${String(s)}` : String(s)), '');

const cache = new Map<string, ConfigSchema>();
function schemaFor(options: ValidateOptions) {
  const key = (options.customTypes ?? []).join('|');
  let schema = cache.get(key);
  if (!schema) cache.set(key, (schema = createConfigSchema(options)));
  return schema;
}

type ZIssue = {
  code: string; path: PropertyKey[]; message: string; input?: unknown; keys?: string[]; errors?: ZIssue[][];
};

/** Zod issues → flat ConfigIssues. Picks the right branch of the row union and splits multi-key messages. */
function collect(list: readonly ZIssue[], prefix: readonly PropertyKey[], out: ConfigIssue[]) {
  for (const iss of list) {
    const path = [...prefix, ...iss.path];
    const last = iss.path[iss.path.length - 1];

    // `fields[i]` is `group row | field`: report the branch the author clearly meant
    if (iss.code === 'invalid_union' && typeof last === 'number' && iss.errors?.length) {
      if (!isObj(iss.input)) {
        out.push({ path: toPath(path), message: `A field must be an object, got ${typeOf(iss.input)}.` });
      } else {
        const branch = 'group' in iss.input ? iss.errors[0] : iss.errors[1];
        collect(branch ?? [], path, out);
      }
      continue;
    }

    if (iss.code === 'unrecognized_keys' && iss.keys) {
      const messages = iss.message.split(MULTI);
      iss.keys.forEach((k, n) => out.push({ path: toPath([...path, k]), message: messages[n] ?? messages[0] }));
      continue;
    }

    // record values: Zod reports the failing option's key in the path
    if (iss.code === 'invalid_type' && iss.path.includes('options') && iss.path[iss.path.length - 1] !== 'options') {
      out.push({ path: toPath(path), message: `Option "${String(last)}" must map to a string value, got ${typeOf(iss.input)}.` });
      continue;
    }

    out.push({ path: toPath(path), message: iss.message });
  }
}

/** Rules that span several fields: unique names, `sameAs` targets. Defensive: runs on whatever shape arrived. */
function crossChecks(config: Record<string, unknown>): ConfigIssue[] {
  const issues: ConfigIssue[] = [];
  if (!Array.isArray(config.fields)) return issues;
  const names = new Map<string, string>();
  const sameAs: { path: string; target: string }[] = [];

  const visit = (f: unknown, path: string) => {
    if (!isObj(f)) return;
    if (typeof f.name === 'string' && f.name !== '') {
      if (names.has(f.name)) issues.push({ path: `${path}.name`, message: `Duplicate field name "${f.name}" (also used at ${names.get(f.name)}). Names must be unique.` });
      else names.set(f.name, path);
    }
    if (typeof f.sameAs === 'string') sameAs.push({ path: `${path}.sameAs`, target: f.sameAs });
  };

  config.fields.forEach((row, i) => {
    if (isObj(row) && Array.isArray(row.group)) row.group.forEach((item, j) => isObj(item) && visit(item.field, `fields[${i}].group[${j}].field`));
    else visit(row, `fields[${i}]`);
  });
  for (const { path, target } of sameAs) if (!names.has(target)) issues.push({ path, message: `"sameAs" refers to "${target}", but no field has that name.` });
  return issues;
}

/** Returns every problem found (empty array = valid). Never throws. */
export function validateConfig(config: unknown, options: ValidateOptions = {}): ConfigIssue[] {
  const result = z.safeParse(schemaFor(options), config, { reportInput: true });
  const issues: ConfigIssue[] = [];
  if (!result.success) collect(result.error.issues as unknown as ZIssue[], [], issues);
  if (isObj(config)) issues.push(...crossChecks(config));
  return issues;
}

export function formatIssues(issues: readonly ConfigIssue[]): string {
  return issues.map((i) => `  • ${i.path || '(root)'}: ${i.message}`).join('\n');
}

export class ConfigError extends Error {
  readonly issues: readonly ConfigIssue[];
  constructor(issues: readonly ConfigIssue[]) {
    super(`Invalid form config (${issues.length} problem${issues.length === 1 ? '' : 's'}):\n${formatIssues(issues)}`);
    this.name = 'ConfigError';
    this.issues = issues;
  }
}

/** Throws a `ConfigError` listing every problem. Narrows the type when it returns. */
export function assertValidConfig(config: unknown, options?: ValidateOptions): asserts config is FormConfig {
  const issues = validateConfig(config, options);
  if (issues.length) throw new ConfigError(issues);
}

/** The validator as a Standard Schema (flat issues with readable messages), so it composes with anything that accepts one. */
export function configSchema(options?: ValidateOptions): StandardSchemaV1<unknown, FormConfig> {
  return {
    '~standard': {
      version: 1,
      vendor: 'dynamic-forms',
      validate: (value) => {
        const issues = validateConfig(value, options);
        return issues.length
          ? { issues: issues.map((i) => ({ message: i.message, path: i.path ? i.path.split(/[.[\]]+/).filter(Boolean) : undefined })) }
          : { value: value as FormConfig };
      },
    },
  };
}
