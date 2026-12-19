import { type FormEvent } from 'react';
import { useNativeForm } from '../hooks/useNativeForm';
import { assertValidConfig } from '../helpers/validateConfig';
import { applyPresets, flattenFields, isGroup, normalizeConfig } from '../helpers/normalize';
import type { FieldConfig, FormConfig, FormSchema, FormValues } from '../types';
import FieldControl from './FieldControl';
import type { FieldRegistry } from './FieldShell';
import { SPAN, button, cx, errorText } from './classes';

export interface FormProps {
  /** Form definition. Legacy kwesforms JSON (`rules`, `group`/`size`) is accepted. */
  config?: FormConfig;
  /** @deprecated use `config` */
  data?: FormConfig;
  /** @deprecated no longer used; set `action` explicitly. */
  id?: string;
  /** Native submission target, used when no `onSubmit` is given. */
  action?: string;
  method?: 'get' | 'post' | 'dialog';
  /** Any Standard Schema. Runs after native validation passes. */
  schema?: FormSchema;
  onSubmit?: (values: any, event: FormEvent<HTMLFormElement>) => unknown | Promise<unknown>;
  /** Called after `onSubmit` resolves, with its return value and the submitted values. */
  onSuccess?: (result: any, values: any) => void;
  /** Called when `onSubmit` throws or rejects. */
  onError?: (error: unknown, values: any) => void;
  /** Reset the fields after a successful submit. */
  resetOnSuccess?: boolean;
  /** @deprecated alias of `onSubmit` */
  handler?: (values: FormValues, event: FormEvent<HTMLFormElement>) => unknown | Promise<unknown>;
  /** `[{name: value}]` or `{name: value}`: sets default values */
  presets?: Record<string, string> | Record<string, string>[];
  /** Render `config.disclaimer` as HTML. Only enable for trusted configs. */
  allowHtmlDisclaimer?: boolean;
  /** Custom field renderers by `field.type`. Overrides built-ins of the same type. */
  fields?: FieldRegistry;
  className?: string;
}

const Cell = ({ field, size, errors, registry }: { field: FieldConfig; size?: number; errors: Record<string, string>; registry?: FieldRegistry }) =>
  field.type === 'hidden' && !registry?.hidden ? (
    <FieldControl field={field} />
  ) : (
    <div className={cx('col-span-12', size ? SPAN[size] : undefined)}>
      <FieldControl field={field} error={errors[field.name]} registry={registry} />
    </div>
  );

export default function Form({
  config, data, action, method = 'post', schema, onSubmit, onSuccess, onError, resetOnSuccess, handler, presets, allowHtmlDisclaimer = false, fields, className,
}: FormProps) {
  const source = config ?? data;
  if (!source) throw new Error('<Form> requires a `config` prop');
  // fail early with every problem listed (shown by the nearest error boundary)
  assertValidConfig(source, { customTypes: fields ? Object.keys(fields) : [] });
  const form = applyPresets(normalizeConfig(source), presets);
  const { formProps, errors, status } = useNativeForm({ schema, onSubmit: onSubmit ?? handler, onSuccess, onError, resetOnSuccess });
  const submitting = status === 'submitting';
  const hasFile = flattenFields(form).some((f) => f.type === 'file');

  return (
    <form {...formProps} action={action} method={method} encType={hasFile ? 'multipart/form-data' : undefined} acceptCharset="utf-8" className={cx('w-full space-y-4 bg-white p-6 shadow-md', className)}>
      {form.title && (
        <header>
          <h2 className="text-2xl font-bold text-gray-900">{form.title}</h2>
          {form.subTitle && <p className="mt-1 text-lg text-gray-700">{form.subTitle}</p>}
        </header>
      )}

      <div className="grid grid-cols-12 gap-4">
        {form.fields.map((f, i) =>
          isGroup(f)
            ? f.group.map((g) => <Cell key={g.field.name} field={g.field} size={g.size} errors={errors} registry={fields} />)
            : <Cell key={`${f.name}-${i}`} field={f} errors={errors} registry={fields} />
        )}
      </div>

      {errors[''] && <p role="alert" className={errorText}>{errors['']}</p>}
      {status === 'success' && form.submission?.success && <output className="block text-sm text-green-700">{form.submission.success}</output>}
      {status === 'error' && form.submission?.error && !errors[''] && <p role="alert" className={errorText}>{form.submission.error}</p>}

      <button type="submit" data-testid="submit-button" disabled={submitting} className={button}>
        {form.submission?.button || 'Submit'}
      </button>

      {form.disclaimer && (allowHtmlDisclaimer
        ? <p className="text-sm text-gray-500 [&_a]:underline" dangerouslySetInnerHTML={{ __html: form.disclaimer }} />
        : <p className="text-sm text-gray-500">{form.disclaimer}</p>)}
    </form>
  );
}
