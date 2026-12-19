/**
 * Companion to contact.json: the rules HTML can't express.
 *
 * contact.json already declares the native constraints (required, minLength, pattern, type=email…),
 * which the browser enforces first. This schema runs afterwards, on the submitted FormData values, and
 *   1. checks what native validation can't (an email with a real domain, "phone required if you want a call"),
 *   2. normalises FormData quirks (one checked box = string, several = array, none = missing),
 *   3. returns typed output, which is what `onSubmit` receives.
 *
 * Zod is used here, but any Standard Schema (Valibot, ArkType, hand-written…) works the same way.
 */
import { z } from 'zod';

export const contactSchema = z
  .object({
    first_name: z.string().min(2),
    last_name: z.string(),
    email: z.email('Enter a valid email address, like name@example.com'),
    phone: z.string(), // optional in the form: FormData sends '' when left empty
    topic: z.enum(['sales', 'support', 'other']),
    contact_via: z.enum(['email', 'phone']),
    message: z.string().min(10),
    // checkbox group: absent (none) | string (one) | string[] (several) → always string[]
    interests: z.preprocess((v) => (v === undefined ? [] : Array.isArray(v) ? v : [v]), z.array(z.enum(['news', 'events']))),
    // a single checkbox submits "on" when checked → boolean true
    terms: z.literal('on').transform(() => true as const),
    source: z.string(),
  })
  // cross-field rule: HTML can't say "required only when another field has a value"
  .refine((v) => v.contact_via !== 'phone' || v.phone.trim() !== '', {
    path: ['phone'],
    message: 'Add a phone number so we can call you',
  });

export type ContactValues = z.output<typeof contactSchema>;
