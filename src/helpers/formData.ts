import type { FormValues } from '../types';

/** FormData → plain object. Repeated names (checkbox groups, multi-select) become arrays. */
export function formDataToObject(fd: FormData): FormValues {
  const out: FormValues = {};
  for (const key of new Set(fd.keys())) {
    const all = fd.getAll(key);
    out[key] = all.length > 1 ? all : all[0];
  }
  return out;
}
