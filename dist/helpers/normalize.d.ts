import type { Constraints, FieldConfig, FieldGroup, FormConfig } from '../types';
export declare function rulesToConstraints(rules?: string): Constraints;
export declare const isGroup: (f: FieldConfig | FieldGroup) => f is FieldGroup;
export declare function normalizeConfig(config: FormConfig): FormConfig;
export declare function flattenFields(config: FormConfig): FieldConfig[];
export declare function applyPresets(config: FormConfig, presets?: Record<string, string> | Record<string, string>[]): FormConfig;
