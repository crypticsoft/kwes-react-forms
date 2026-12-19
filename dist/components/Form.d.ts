import { type FormEvent } from 'react';
import type { FormConfig, FormSchema, FormValues } from '../types';
import type { FieldRegistry } from './FieldShell';
export interface FormProps {
    config?: FormConfig;
    data?: FormConfig;
    id?: string;
    action?: string;
    method?: 'get' | 'post' | 'dialog';
    schema?: FormSchema;
    onSubmit?: (values: any, event: FormEvent<HTMLFormElement>) => unknown | Promise<unknown>;
    onSuccess?: (result: any, values: any) => void;
    onError?: (error: unknown, values: any) => void;
    resetOnSuccess?: boolean;
    handler?: (values: FormValues, event: FormEvent<HTMLFormElement>) => unknown | Promise<unknown>;
    presets?: Record<string, string> | Record<string, string>[];
    allowHtmlDisclaimer?: boolean;
    fields?: FieldRegistry;
    className?: string;
}
export default function Form({ config, data, action, method, schema, onSubmit, onSuccess, onError, resetOnSuccess, handler, presets, allowHtmlDisclaimer, fields, className, }: FormProps): import("react").JSX.Element;
