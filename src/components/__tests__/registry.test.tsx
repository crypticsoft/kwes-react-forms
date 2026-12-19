import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Form from '../Form';
import { FieldShell, getNativeProps, type FieldRenderProps } from '../FieldShell';
import type { BaseField, CustomFields, FormConfig } from '../../types';
import contact from '../../../_examples/contact.json';

// Type augmentation as a consumer would write it (`declare module '<package>/types'`).
declare module '../../types' {
  interface CustomFields {
    rating: { type: 'rating'; max?: number };
  }
}

/** A custom field: a native <select> of 1..max, wrapped in the shared shell. */
function Rating({ field, id, error }: FieldRenderProps<CustomFields['rating'] & BaseField>) {
  const max = field.max ?? 5;
  return (
    <FieldShell id={id} field={field} error={error}>
      <select {...getNativeProps(field, id, error)} defaultValue="">
        <option value="">–</option>
        {Array.from({ length: max }, (_, i) => <option key={i} value={i + 1}>{'★'.repeat(i + 1)}</option>)}
      </select>
    </FieldShell>
  );
}

const Shout = ({ field, id }: FieldRenderProps) => <input id={id} name={field.name} data-custom="yes" aria-label={field.label} />;

const config: FormConfig = {
  fields: [
    { type: 'text', name: 'name', label: 'Name' },
    { type: 'rating', name: 'stars', label: 'Rating', required: true, max: 3 },
  ],
};

describe('custom field types', () => {
  it('renders a registered type with the shared label/help/error shell and native constraints', () => {
    render(<Form config={config} fields={{ rating: Rating }} />);
    const el = screen.getByLabelText('Rating') as HTMLSelectElement;
    expect(el.required).toBe(true);
    expect(el.options.length).toBe(4);
  });

  it('includes the custom value in FormData and blocks submit natively when required', async () => {
    const onSubmit = vi.fn(); const u = userEvent.setup();
    render(<Form config={config} fields={{ rating: Rating }} onSubmit={onSubmit} />);
    await u.click(screen.getByRole('button', { name: 'Submit' }));
    expect(await screen.findByRole('alert')).toBeTruthy(); // browser's required message, shown by the shell
    expect(onSubmit).not.toHaveBeenCalled();

    await u.selectOptions(screen.getByLabelText('Rating'), '2');
    await u.click(screen.getByRole('button', { name: 'Submit' }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit.mock.calls[0][0]).toEqual({ name: '', stars: '2' });
  });

  it('lets a registered renderer override a built-in type', () => {
    render(<Form config={{ fields: [{ type: 'text', name: 'n', label: 'N' }] }} fields={{ text: Shout }} />);
    expect(screen.getByLabelText('N').getAttribute('data-custom')).toBe('yes');
  });

  it('throws an actionable error for an unregistered type', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<Form config={config} />)).toThrow(/Unknown field type "rating".*fields=\{\{ rating: MyField \}\}/s);
    spy.mockRestore();
  });
});

describe('shipped example (_examples/contact.json)', () => {
  it('uses native constraints only (no legacy `rules`)', () => {
    expect(JSON.stringify(contact)).not.toContain('"rules"');
  });

  it('renders every field type it declares and enforces its constraints', async () => {
    const onSubmit = vi.fn(); const u = userEvent.setup();
    const { container } = render(<Form config={contact as FormConfig} onSubmit={onSubmit} />);
    expect(screen.getByLabelText('First name').getAttribute('minlength')).toBe('2');
    expect(screen.getByLabelText('Message').tagName).toBe('TEXTAREA');
    expect(container.querySelectorAll('fieldset legend').length).toBe(2); // radio + checkbox group
    expect(container.querySelector<HTMLInputElement>('input[name=source]')!.value).toBe('website');
    expect((container.querySelector('input[name=contact_via][value=email]') as HTMLInputElement).checked).toBe(true);

    await u.click(screen.getByRole('button', { name: 'Send message' }));
    expect(onSubmit).not.toHaveBeenCalled();

    await u.type(screen.getByLabelText('First name'), 'Jo');
    await u.type(screen.getByLabelText('Last name'), 'Smith');
    await u.type(screen.getByLabelText('Email', { selector: 'input[type=email]' }), 'jo@example.com');
    await u.selectOptions(screen.getByLabelText('Topic'), 'support');
    await u.type(screen.getByLabelText('Message'), 'Hello, I need some help.');
    await u.click(screen.getByLabelText('Events'));
    await u.click(screen.getByLabelText(/I agree to be contacted/));
    await u.click(screen.getByRole('button', { name: 'Send message' }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit.mock.calls[0][0]).toMatchObject({
      first_name: 'Jo', last_name: 'Smith', email: 'jo@example.com', topic: 'support', contact_via: 'email',
      interests: 'events', terms: 'on', source: 'website',
    });
  });
});

describe('file fields', () => {
  it('sets multipart encoding when the form has a file field', () => {
    const { container } = render(<Form config={{ fields: [{ type: 'file', name: 'cv', label: 'CV' }] }} />);
    expect(container.querySelector('form')!.enctype).toBe('multipart/form-data');
  });
});
