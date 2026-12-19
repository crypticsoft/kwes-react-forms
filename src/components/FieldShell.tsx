import type { ReactNode } from 'react';
import type { BaseField } from '../types';
import { cx, label as labelCls, required, help as helpCls, errorText } from './classes';

/** Props every field renderer receives (built-in and custom). */
export interface FieldRenderProps<F extends BaseField = BaseField & { type: string }> {
  field: F;
  /** Stable id for the control; use it for `id`, `htmlFor` and aria wiring. */
  id: string;
  /** Current error message for this field (native or schema), if any. */
  error?: string;
}

/** Map of `field.type` → renderer. Entries override built-ins of the same type. */
export type FieldRegistry = Record<string, (props: FieldRenderProps<any>) => ReactNode>;

/**
 * Native constraint + a11y attributes for a control: spread them on your `<input>`/`<select>`/`<textarea>`.
 * Keep `name` so the value is included in FormData.
 */
export function getNativeProps(f: BaseField, id: string, error?: string) {
  return {
    id,
    name: f.name,
    required: f.required,
    disabled: f.disabled,
    autoComplete: f.autoComplete,
    'aria-invalid': error ? (true as const) : undefined,
    'aria-describedby': error ? `${id}-error` : f.help ? `${id}-help` : undefined,
    'data-same-as': f.sameAs,
  };
}

/** Label, help text and error message wrapper. Wrap custom controls in it to match the built-ins. */
export function FieldShell({ id, field, error, children, labelFor = true }: FieldRenderProps & { children: ReactNode; labelFor?: boolean }) {
  return (
    <div>
      {labelFor && <label htmlFor={id} className={cx(labelCls, field.required && required)}>{field.label}</label>}
      <div className={labelFor ? 'mt-1' : ''}>{children}</div>
      {field.help && <p id={`${id}-help`} className={helpCls}>{field.help}</p>}
      {error && <p id={`${id}-error`} role="alert" className={errorText}>{error}</p>}
    </div>
  );
}
