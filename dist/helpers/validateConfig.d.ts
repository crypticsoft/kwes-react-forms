import type { FormConfig, StandardSchemaV1 } from '../types';
import { type CreateOptions } from './configSchema';
export { BUILT_IN_TYPES, FIELD_KEYS, FORM_KEYS, SUBMISSION_KEYS, createConfigSchema } from './configSchema';
export interface ConfigIssue {
    path: string;
    message: string;
}
export type ValidateOptions = CreateOptions;
export declare function validateConfig(config: unknown, options?: ValidateOptions): ConfigIssue[];
export declare function formatIssues(issues: readonly ConfigIssue[]): string;
export declare class ConfigError extends Error {
    readonly issues: readonly ConfigIssue[];
    constructor(issues: readonly ConfigIssue[]);
}
export declare function assertValidConfig(config: unknown, options?: ValidateOptions): asserts config is FormConfig;
export declare function configSchema(options?: ValidateOptions): StandardSchemaV1<unknown, FormConfig>;
