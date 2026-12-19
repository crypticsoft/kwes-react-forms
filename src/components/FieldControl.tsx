import { useId } from 'react';
import type { BuiltInFieldConfig, FieldConfig } from '../types';
import { FieldShell as Shell, getNativeProps as nativeProps, type FieldRegistry } from './FieldShell';
import { cx, control, label as labelCls, required, help as helpCls, errorText, checkLabel, checkInput } from './classes';

interface Props { field: FieldConfig; error?: string; registry?: FieldRegistry }

const INPUT_TYPES = new Set(['text', 'email', 'password', 'tel', 'url', 'number', 'range', 'date', 'time', 'datetime-local', 'file', 'datepicker']);

/** Radio groups / checkbox groups render in a fieldset so the legend labels the group. */
function OptionsControl({ field, error }: { field: Extract<BuiltInFieldConfig, { type: 'radio' | 'checkboxGroup' }>; error?: string }) {
  const id = useId();
  const inputType = field.type === 'radio' ? 'radio' : 'checkbox';
  return (
    <fieldset aria-describedby={error ? `${id}-error` : undefined}>
      <legend className={cx(labelCls, field.required && inputType === 'radio' && required)}>{field.label}</legend>
      <div className="mt-1 space-y-1">
        {Object.entries(field.options).map(([text, value]) => (
          <label key={value} className={checkLabel}>
            <input
              type={inputType}
              name={field.name}
              value={value}
              // native `required` on a radio group applies to the whole group; on checkboxes it'd force all
              required={inputType === 'radio' ? field.required : undefined}
              defaultChecked={field.defaultValue === value}
              disabled={field.disabled}
              aria-invalid={error ? true : undefined}
              className={checkInput}
            />
            {text}
          </label>
        ))}
      </div>
      {field.help && <p className={helpCls}>{field.help}</p>}
      {error && <p id={`${id}-error`} role="alert" className={errorText}>{error}</p>}
    </fieldset>
  );
}

export default function FieldControl({ field: config, error, registry }: Props) {
  const id = useId();
  const cls = cx(control, config.className);

  // Registered renderers win, including over built-in types.
  const Custom = registry?.[config.type];
  if (Custom) return <>{Custom({ field: config, id, error })}</>;

  const field = config as BuiltInFieldConfig;
  switch (field.type) {
    case 'hidden':
      return <input type="hidden" name={field.name} defaultValue={field.defaultValue} />;

    case 'textarea':
      return (
        <Shell id={id} field={field} error={error}>
          <textarea {...nativeProps(field, id, error)} rows={field.rows ?? 4} minLength={field.minLength} maxLength={field.maxLength}
            placeholder={field.placeholder} defaultValue={field.defaultValue} className={cls} />
        </Shell>
      );

    case 'select': {
      const placeholder = field.defaultOption ? Object.entries(field.defaultOption)[0] : ['Select One', ''];
      return (
        <Shell id={id} field={field} error={error}>
          <select {...nativeProps(field, id, error)} multiple={field.multiple} size={field.size}
            defaultValue={field.multiple ? undefined : field.defaultValue ?? ''} className={cls}>
            {!field.multiple && <option value={placeholder[1]}>{placeholder[0]}</option>}
            {Object.entries(field.options).map(([text, value]) => <option key={value} value={value}>{text}</option>)}
          </select>
        </Shell>
      );
    }

    case 'checkbox':
      return (
        <Shell id={id} field={field} error={error} labelFor={false}>
          <label htmlFor={id} className={checkLabel}>
            <input type="checkbox" {...nativeProps(field, id, error)} defaultChecked={field.defaultValue === 'on' || field.defaultValue === 'true'} className={checkInput} />
            <span className={cx(field.required && required)}>{field.label}</span>
          </label>
        </Shell>
      );

    case 'radio':
    case 'checkboxGroup':
      return <OptionsControl field={field} error={error} />;

    default: {
      if (!INPUT_TYPES.has(field.type)) {
        throw new Error(
          `No renderer for field type "${field.type}" (field "${field.name}"). ` +
          `Register one with the \`fields\` prop, e.g. <Form fields={{ ${field.type}: MyField }} />.`
        );
      }
      const type = field.type === 'datepicker' ? 'date' : field.type;
      return (
        <Shell id={id} field={field} error={error}>
          <input {...nativeProps(field, id, error)} type={type} placeholder={field.placeholder} defaultValue={field.defaultValue}
            minLength={field.minLength} maxLength={field.maxLength} min={field.min} max={field.max} step={field.step}
            pattern={field.pattern} multiple={field.multiple} accept={field.accept} className={cls} />
        </Shell>
      );
    }
  }
}
