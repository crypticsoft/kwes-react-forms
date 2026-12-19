import * as z from 'zod/mini';
export declare const INPUT_TYPES: readonly ['text', 'email', 'password', 'tel', 'url', 'number', 'range', 'date', 'time', 'datetime-local', 'file', 'datepicker'];
export declare const BUILT_IN_TYPES: readonly ["text", "email", "password", "tel", "url", "number", "range", "date", "time", "datetime-local", "file", "datepicker", "hidden", "textarea", "select", "checkbox", "radio", "checkboxGroup"];
export declare const FORM_KEYS: readonly ['id', 'title', 'subTitle', 'fields', 'disclaimer', 'submission'];
export declare const SUBMISSION_KEYS: readonly ['button', 'success', 'error'];
export declare const MULTI = "\0";
export declare const typeOf: (v: unknown) => "array" | "bigint" | "boolean" | "function" | "null" | "number" | "object" | "string" | "symbol" | "undefined";
export declare function isValidPattern(pattern: string): boolean;
export declare function suggest(key: string, allowed: readonly string[]): string;
export declare const FIELD_KEYS: {
    readonly input: string[];
    readonly hidden: string[];
    readonly textarea: string[];
    readonly select: string[];
    readonly checkbox: string[];
    readonly options: string[];
};
export interface CreateOptions {
    customTypes?: readonly string[];
}
export declare function createFieldSchema(options?: CreateOptions): z.ZodMiniDiscriminatedUnion<never, "type">;
export declare function createConfigSchema(options?: CreateOptions): z.ZodMiniObject<{
    id: z.ZodMiniOptional<z.ZodMiniString<string>>;
    title: z.ZodMiniOptional<z.ZodMiniString<string>>;
    subTitle: z.ZodMiniOptional<z.ZodMiniString<string>>;
    disclaimer: z.ZodMiniOptional<z.ZodMiniString<string>>;
    submission: z.ZodMiniOptional<z.ZodMiniObject<{
        button: z.ZodMiniOptional<z.ZodMiniString<string>>;
        success: z.ZodMiniOptional<z.ZodMiniString<string>>;
        error: z.ZodMiniOptional<z.ZodMiniString<string>>;
    }, z.core.$strict>>;
    fields: z.ZodMiniArray<z.ZodMiniUnion<readonly [z.ZodMiniObject<{
        group: z.ZodMiniArray<z.ZodMiniObject<{
            size: z.ZodMiniOptional<z.ZodMiniInt>;
            field: z.ZodMiniDiscriminatedUnion<never, "type">;
        }, z.core.$strict>>;
    }, z.core.$strict>, z.ZodMiniDiscriminatedUnion<never, "type">]>>;
}, z.core.$strict>;
export type ConfigSchema = ReturnType<typeof createConfigSchema>;
