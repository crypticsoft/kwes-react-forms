import type { ReactNode } from 'react';
import type { BaseField } from '../types';
export interface FieldRenderProps<F extends BaseField = BaseField & {
    type: string;
}> {
    field: F;
    id: string;
    error?: string;
}
export type FieldRegistry = Record<string, (props: FieldRenderProps<any>) => ReactNode>;
export declare function getNativeProps(f: BaseField, id: string, error?: string): {
    id: string;
    name: string;
    required: boolean | undefined;
    disabled: boolean | undefined;
    autoComplete: string | undefined;
    'aria-invalid': true | undefined;
    'aria-describedby': string | undefined;
    'data-same-as': string | undefined;
};
export declare function FieldShell({ id, field, error, children, labelFor }: FieldRenderProps & {
    children: ReactNode;
    labelFor?: boolean;
}): import("react").JSX.Element;
