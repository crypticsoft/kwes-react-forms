/** Tailwind utility classes, kept as full static strings so Tailwind's scanner finds them. */
export const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

export const control =
  'block w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm shadow-sm ' +
  'placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 ' +
  'aria-invalid:border-red-600 aria-invalid:focus:ring-red-300 disabled:cursor-not-allowed disabled:opacity-50';

export const label = 'block text-sm font-semibold text-gray-800';
export const required = "after:ml-1 after:text-gray-500 after:content-['*']";
export const help = 'mt-1 text-xs text-gray-500';
export const errorText = 'mt-1 text-xs text-red-600';
export const checkLabel = 'flex items-center gap-2 text-sm text-gray-800';
export const checkInput = 'h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500';
export const button =
  'inline-flex w-full items-center justify-center rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white ' +
  'hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-60';

// Tailwind can't see dynamically built class names, so the 12-column spans are listed in full.
export const SPAN: Record<number, string> = {
  1: 'sm:col-span-1', 2: 'sm:col-span-2', 3: 'sm:col-span-3', 4: 'sm:col-span-4',
  5: 'sm:col-span-5', 6: 'sm:col-span-6', 7: 'sm:col-span-7', 8: 'sm:col-span-8',
  9: 'sm:col-span-9', 10: 'sm:col-span-10', 11: 'sm:col-span-11', 12: 'sm:col-span-12',
};
