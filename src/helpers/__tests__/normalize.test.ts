import { describe, it, expect } from 'vitest';
import { rulesToConstraints, normalizeConfig, applyPresets, flattenFields } from '../normalize';
import { formDataToObject } from '../formData';
import type { FormConfig } from '../../types';

describe('rulesToConstraints', () => {
  it('maps kwes rules to native constraints', () => {
    expect(rulesToConstraints('required|min:8|same:password')).toEqual({ required: true, minLength: 8, sameAs: 'password' });
    expect(rulesToConstraints('accepted')).toEqual({ required: true });
    expect(rulesToConstraints('required|email')).toEqual({ required: true }); // `email` is expressed by the field type
    expect(rulesToConstraints(undefined)).toEqual({});
  });
});

describe('normalizeConfig / applyPresets', () => {
  const legacy = {
    fields: [{ group: [{ size: 6, field: { type: 'datepicker', name: 'd', label: 'D', rules: 'required' } }] }],
  } as unknown as FormConfig;

  it('rewrites legacy fields without mutating the input', () => {
    const out = normalizeConfig(legacy);
    expect(flattenFields(out)[0]).toEqual({ type: 'date', name: 'd', label: 'D', required: true });
    expect(flattenFields(legacy)[0].rules).toBe('required');
  });

  it('applies array and object presets', () => {
    const cfg = normalizeConfig(legacy);
    expect(flattenFields(applyPresets(cfg, [{ d: '2026-01-01' }]))[0].defaultValue).toBe('2026-01-01');
    expect(flattenFields(applyPresets(cfg, { d: '2026-02-02' }))[0].defaultValue).toBe('2026-02-02');
    expect(flattenFields(cfg)[0].defaultValue).toBeUndefined();
  });
});

describe('formDataToObject', () => {
  it('collapses single values and keeps repeated names as arrays', () => {
    const fd = new FormData();
    fd.append('a', '1'); fd.append('b', 'x'); fd.append('b', 'y');
    expect(formDataToObject(fd)).toEqual({ a: '1', b: ['x', 'y'] });
  });
});
