import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Form from '../Form';
import type { FormConfig } from '../../types';
import contact from '../../../_examples/contact.json';
import { contactSchema, type ContactValues } from '../../../_examples/contact.schema';

const config = contact as FormConfig;

async function fillRequired(u: ReturnType<typeof userEvent.setup>) {
  await u.type(screen.getByLabelText('First name'), 'Jo');
  await u.type(screen.getByLabelText('Last name'), 'Smith');
  await u.type(screen.getByLabelText('Email', { selector: 'input[type=email]' }), 'jo@example.com');
  await u.selectOptions(screen.getByLabelText('Topic'), 'support');
  await u.type(screen.getByLabelText('Message'), 'Hello, I need some help.');
  await u.click(screen.getByLabelText(/I agree to be contacted/));
}

describe('_examples/contact.json + contact.schema.ts (Zod)', () => {
  it('returns typed, normalised output from onSubmit', async () => {
    const onSubmit = vi.fn<(v: ContactValues) => void>();
    const u = userEvent.setup();
    render(<Form config={config} schema={contactSchema} onSubmit={onSubmit} />);
    await fillRequired(u);
    await u.click(screen.getByLabelText('Events'));
    await u.click(screen.getByRole('button', { name: 'Send message' }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit.mock.calls[0][0]).toEqual({
      first_name: 'Jo', last_name: 'Smith', email: 'jo@example.com', phone: '', topic: 'support', contact_via: 'email',
      message: 'Hello, I need some help.',
      interests: ['events'], // one checked box arrives as a string; the schema makes it an array
      terms: true,           // "on" → true
      source: 'website',
    });
  });

  it('normalises "no boxes checked" to an empty array', async () => {
    const onSubmit = vi.fn(); const u = userEvent.setup();
    render(<Form config={config} schema={contactSchema} onSubmit={onSubmit} />);
    await fillRequired(u);
    await u.click(screen.getByRole('button', { name: 'Send message' }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit.mock.calls[0][0].interests).toEqual([]);
  });

  it('enforces the cross-field rule HTML cannot express', async () => {
    const onSubmit = vi.fn(); const u = userEvent.setup();
    render(<Form config={config} schema={contactSchema} onSubmit={onSubmit} />);
    await fillRequired(u);
    await u.click(screen.getByLabelText('Phone', { selector: 'input[type=radio]' }));
    await u.click(screen.getByRole('button', { name: 'Send message' }));
    expect(await screen.findByText('Add a phone number so we can call you')).toBeTruthy();
    expect(screen.getByLabelText('Phone', { selector: 'input[type=tel]' }).getAttribute('aria-invalid')).toBe('true');
    expect(onSubmit).not.toHaveBeenCalled();

    await u.type(screen.getByLabelText('Phone', { selector: 'input[type=tel]' }), '555 123 4567');
    await u.click(screen.getByRole('button', { name: 'Send message' }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
  });

  it('rejects an email the browser accepts (a@b) with the schema message', async () => {
    const onSubmit = vi.fn(); const u = userEvent.setup();
    render(<Form config={config} schema={contactSchema} onSubmit={onSubmit} />);
    await fillRequired(u);
    const email = screen.getByLabelText('Email', { selector: 'input[type=email]' });
    await u.clear(email);
    await u.type(email, 'a@b');
    await u.click(screen.getByRole('button', { name: 'Send message' }));
    expect(await screen.findByText('Enter a valid email address, like name@example.com')).toBeTruthy();
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
