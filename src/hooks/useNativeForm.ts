import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { formDataToObject } from '../helpers/formData';
import type { FormSchema, FormStatus, FormValues, StandardSchemaV1 } from '../types';

export interface UseNativeFormOptions {
  /** Any Standard Schema (Zod, Valibot, ArkType…). Runs after native constraint validation passes. */
  schema?: FormSchema;
  /**
   * Called with the (schema-parsed, if a schema is given) values.
   * Return/await a promise to drive `status`. When omitted the form submits natively to its `action`.
   */
  onSubmit?: (values: any, event: FormEvent<HTMLFormElement>) => unknown | Promise<unknown>;
  /**
   * Called after `onSubmit` resolves. Receives whatever `onSubmit` returned (e.g. the parsed response)
   * and the submitted values. An error thrown here does not fail the submission; it is reported via `reportError()` (window 'error' event).
   */
  onSuccess?: (result: any, values: any) => void;
  /** Called when `onSubmit` throws or rejects. Schema/native validation failures do not call it. */
  onError?: (error: unknown, values: any) => void;
  /** Reset the form after a successful submit. Default: false. */
  resetOnSuccess?: boolean;
}

function issueKey(issue: StandardSchemaV1.Issue): string {
  const first = issue.path?.[0];
  if (first === undefined) return '';
  return String(typeof first === 'object' ? first.key : first);
}

/** Keep `sameAs` fields in sync using the Constraint Validation API. */
function syncCustomValidity(form: HTMLFormElement) {
  form.querySelectorAll<HTMLInputElement>('[data-same-as]').forEach((el) => {
    const other = form.elements.namedItem(el.dataset.sameAs!) as HTMLInputElement | null;
    el.setCustomValidity(other && el.value !== other.value ? 'Values do not match' : '');
  });
}

/**
 * Plain-hook form engine: native constraint validation first, optional Standard Schema second,
 * values read with `FormData`. No state per field, inputs stay uncontrolled.
 */
export function useNativeForm({ schema, onSubmit, onSuccess, onError, resetOnSuccess = false }: UseNativeFormOptions = {}) {
  const ref = useRef<HTMLFormElement>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<FormStatus>('idle');

  useEffect(() => {
    const form = ref.current;
    if (!form) return;
    syncCustomValidity(form);
    // `invalid` doesn't bubble: capture it to collect the browser's own messages,
    // and prevent the default native bubble so we can render messages inline.
    const onInvalid = (e: Event) => {
      e.preventDefault();
      const el = e.target as HTMLInputElement;
      // focus only the first invalid control in document order
      if (el === form.querySelector('input:invalid, select:invalid, textarea:invalid')) el.focus();
      setErrors((prev) => ({ ...prev, [el.name]: el.validationMessage }));
    };
    form.addEventListener('invalid', onInvalid, true);
    return () => form.removeEventListener('invalid', onInvalid, true);
  }, []);

  const handleInput = useCallback((e: FormEvent<HTMLFormElement>) => {
    const target = e.target as HTMLInputElement;
    syncCustomValidity(e.currentTarget);
    setStatus((s) => (s === 'success' || s === 'error' ? 'idle' : s));
    setErrors((prev) => {
      if (!(target.name in prev) && !('' in prev)) return prev;
      const { [target.name]: _field, '': _form, ...rest } = prev;
      return rest;
    });
  }, []);

  const handleSubmit = useCallback(async (e: FormEvent<HTMLFormElement>) => {
    // The browser only fires `submit` once native constraints pass.
    const form = e.currentTarget;
    const manage = Boolean(schema || onSubmit);
    if (!manage) return; // native submission to `action`
    e.preventDefault();

    let values: unknown = formDataToObject(new FormData(form));
    if (schema) {
      const result = await schema['~standard'].validate(values);
      if (result.issues) {
        const next: Record<string, string> = {};
        for (const issue of result.issues) next[issueKey(issue)] ??= issue.message;
        setErrors(next);
        setStatus('idle');
        (form.elements.namedItem(Object.keys(next).find(Boolean) ?? '') as HTMLElement | null)?.focus?.();
        return;
      }
      values = result.value;
    }
    setErrors({});

    if (!onSubmit) { form.submit(); return; } // schema-only: validated, now submit natively
    setStatus('submitting');
    let result: unknown;
    try {
      result = await onSubmit(values as FormValues, e);
    } catch (err) {
      setErrors({ '': err instanceof Error ? err.message : 'Submission failed' });
      setStatus('error');
      onError?.(err, values);
      return;
    }
    setStatus('success');
    if (resetOnSuccess) { form.reset(); }
    try {
      onSuccess?.(result, values);
    } catch (err) {
      reportError(err); // a bug in the callback is surfaced to window 'error' handlers, but doesn't fail the submission
    }
  }, [schema, onSubmit, onSuccess, onError, resetOnSuccess]);

  const reset = useCallback(() => { ref.current?.reset(); setErrors({}); setStatus('idle'); }, []);

  return {
    formProps: { ref, onSubmit: handleSubmit, onInput: handleInput },
    errors,
    status,
    reset,
  };
}
