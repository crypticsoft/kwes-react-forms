import type { StandardSchemaV1 } from './standard-schema';
export type { StandardSchemaV1 };
export interface Constraints {
    required?: boolean;
    minLength?: number;
    maxLength?: number;
    min?: number | string;
    max?: number | string;
    step?: number | string;
    pattern?: string;
    multiple?: boolean;
    accept?: string;
    sameAs?: string;
}
export interface BaseField extends Constraints {
    name: string;
    label: string;
    help?: string;
    placeholder?: string;
    className?: string;
    defaultValue?: string;
    disabled?: boolean;
    autoComplete?: string;
    rules?: string;
}
export type InputType = 'text' | 'email' | 'password' | 'tel' | 'url' | 'number' | 'range' | 'date' | 'time' | 'datetime-local' | 'file' | 'hidden' | 'datepicker';
export interface InputField extends BaseField {
    type: InputType;
}
export interface TextareaField extends BaseField {
    type: 'textarea';
    rows?: number;
}
export interface SelectField extends BaseField {
    type: 'select';
    options: Record<string, string>;
    defaultOption?: Record<string, string>;
    size?: number;
}
export interface CheckboxField extends BaseField {
    type: 'checkbox';
}
export interface OptionsField extends BaseField {
    type: 'radio' | 'checkboxGroup';
    options: Record<string, string>;
}
export interface CustomFields {
}
export type CustomFieldConfig = CustomFields[keyof CustomFields] & BaseField;
export type BuiltInFieldConfig = InputField | TextareaField | SelectField | CheckboxField | OptionsField;
export type FieldConfig = BuiltInFieldConfig | CustomFieldConfig;
export type FieldType = FieldConfig['type'];
export interface FieldGroup {
    group: {
        field: FieldConfig;
        size?: number;
    }[];
}
export interface FormConfig {
    id?: string;
    title?: string;
    subTitle?: string;
    fields: (FieldConfig | FieldGroup)[];
    disclaimer?: string;
    submission?: {
        button?: string;
        success?: string;
        error?: string;
    };
}
export type FormValues = Record<string, FormDataEntryValue | FormDataEntryValue[]>;
export type FormStatus = 'idle' | 'submitting' | 'success' | 'error';
export type FormSchema = StandardSchemaV1<Record<string, unknown>, unknown>;
