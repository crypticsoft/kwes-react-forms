import { type FormEvent } from 'react';
import type { FormSchema, FormStatus } from '../types';
export interface UseNativeFormOptions {
    schema?: FormSchema;
    onSubmit?: (values: any, event: FormEvent<HTMLFormElement>) => unknown | Promise<unknown>;
    onSuccess?: (result: any, values: any) => void;
    onError?: (error: unknown, values: any) => void;
    resetOnSuccess?: boolean;
}
export declare function useNativeForm({ schema, onSubmit, onSuccess, onError, resetOnSuccess }?: UseNativeFormOptions): {
    formProps: {
        ref: import("react").RefObject<HTMLFormElement | null>;
        onSubmit: (e: FormEvent<HTMLFormElement>) => Promise<void>;
        onInput: (e: FormEvent<HTMLFormElement>) => void;
    };
    errors: Record<string, string>;
    status: FormStatus;
    reset: () => void;
};
