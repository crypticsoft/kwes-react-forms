import type { StandardSchemaV1 } from './standard-schema';

export type { StandardSchemaV1 };

/** Native HTML constraint attributes, validated by the browser (Constraint Validation API). */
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
  /** Name of another field whose value this one must equal (uses setCustomValidity). */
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
  /** @deprecated kwesforms rule string, e.g. "required|email|min:8". Converted to native constraints by `normalizeConfig`. */
  rules?: string;
}

export type InputType =
  | 'text' | 'email' | 'password' | 'tel' | 'url' | 'number' | 'range'
  | 'date' | 'time' | 'datetime-local' | 'file' | 'hidden'
  /** @deprecated alias of `date` */
  | 'datepicker';

export interface InputField extends BaseField { type: InputType }
export interface TextareaField extends BaseField { type: 'textarea'; rows?: number }
export interface SelectField extends BaseField {
  type: 'select';
  /** label → value */
  options: Record<string, string>;
  /** `{ "Select One": "" }`: becomes the leading placeholder option */
  defaultOption?: Record<string, string>;
  size?: number;
}
export interface CheckboxField extends BaseField { type: 'checkbox' }
export interface OptionsField extends BaseField {
  type: 'radio' | 'checkboxGroup';
  options: Record<string, string>;
}

/**
 * Add your own field types by augmenting this interface (see README → Custom field types):
 *
 *   declare module '<package>/types' {
 *     interface CustomFields { rating: { type: 'rating'; max?: number } }
 *   }
 *
 * Each entry is merged with `BaseField`, so `name`, `label`, `required`, … are available automatically.
 */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface CustomFields {}
export type CustomFieldConfig = CustomFields[keyof CustomFields] & BaseField;

export type BuiltInFieldConfig = InputField | TextareaField | SelectField | CheckboxField | OptionsField;
export type FieldConfig = BuiltInFieldConfig | CustomFieldConfig;
export type FieldType = FieldConfig['type'];

export interface FieldGroup {
  group: { field: FieldConfig; /** columns out of 12 */ size?: number }[];
}

export interface FormConfig {
  id?: string;
  title?: string;
  subTitle?: string;
  fields: (FieldConfig | FieldGroup)[];
  disclaimer?: string;
  submission?: { button?: string; success?: string; error?: string };
}

export type FormValues = Record<string, FormDataEntryValue | FormDataEntryValue[]>;
export type FormStatus = 'idle' | 'submitting' | 'success' | 'error';

export type FormSchema = StandardSchemaV1<Record<string, unknown>, unknown>;
