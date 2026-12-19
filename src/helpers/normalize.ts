import type { Constraints, FieldConfig, FieldGroup, FormConfig } from '../types';

/**
 * Convert a legacy kwesforms `rules` string to native constraints.
 * "required|email|min:8|same:password|accepted"
 * Unknown rules are ignored (put them in your `schema` instead).
 */
export function rulesToConstraints(rules?: string): Constraints {
  const out: Constraints = {};
  if (!rules) return out;
  for (const rule of rules.split('|')) {
    const [name, arg] = rule.split(':');
    switch (name.trim()) {
      case 'required':
      case 'accepted':
        out.required = true;
        break;
      case 'min':
        if (arg) out.minLength = Number(arg);
        break;
      case 'max':
        if (arg) out.maxLength = Number(arg);
        break;
      case 'same':
        if (arg) out.sameAs = arg;
        break;
    }
  }
  return out;
}

function normalizeField(field: FieldConfig): FieldConfig {
  const { rules, ...rest } = field;
  const type = rest.type === 'datepicker' ? 'date' : rest.type;
  // explicit native props win over legacy rules
  return { ...rulesToConstraints(rules), ...rest, type } as FieldConfig;
}

export const isGroup = (f: FieldConfig | FieldGroup): f is FieldGroup => 'group' in f;

/** Accepts the legacy JSON shape and returns a config using only native constraints. */
export function normalizeConfig(config: FormConfig): FormConfig {
  return {
    ...config,
    fields: config.fields.map((f) =>
      isGroup(f) ? { group: f.group.map((g) => ({ ...g, field: normalizeField(g.field) })) } : normalizeField(f)
    ),
  };
}

/** All leaf fields in render order. */
export function flattenFields(config: FormConfig): FieldConfig[] {
  return config.fields.flatMap((f) => (isGroup(f) ? f.group.map((g) => g.field) : [f]));
}

/**
 * Apply presets (`[{name: value}, …]` or `{name: value}`) as default values.
 * Returns a new config; the input is not mutated.
 */
export function applyPresets(config: FormConfig, presets?: Record<string, string> | Record<string, string>[]): FormConfig {
  if (!presets) return config;
  const map: Record<string, string> = Array.isArray(presets) ? Object.assign({}, ...presets) : presets;
  const patch = (f: FieldConfig): FieldConfig => (f.name in map ? { ...f, defaultValue: map[f.name] } : f);
  return {
    ...config,
    fields: config.fields.map((f) => (isGroup(f) ? { group: f.group.map((g) => ({ ...g, field: patch(g.field) })) } : patch(f))),
  };
}
