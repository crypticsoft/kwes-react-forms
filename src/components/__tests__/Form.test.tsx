import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Form from '../Form';
import type { FormConfig, FormSchema } from '../../types';

const config: FormConfig = {
  title: 'Welcome!',
  subTitle: 'Please fill out the form below:',
  disclaimer: 'See <a href="/terms">terms</a>',
  submission: { button: 'Send', success: 'Thanks!' },
  fields: [
    { group: [
      { size: 6, field: { type: 'text', name: 'first_name', label: 'First Name', required: true, minLength: 2 } },
      { size: 6, field: { type: 'email', name: 'email', label: 'Email', required: true } },
    ] },
    { type: 'select', name: 'state', label: 'State', required: true, defaultOption: { 'Select One': '' }, options: { Arizona: 'AZ', Texas: 'TX' } },
    { type: 'checkboxGroup', name: 'pets', label: 'Pets', options: { Cat: 'cat', Dog: 'dog' } },
    { type: 'hidden', name: 'ref', label: '', defaultValue: 'abc' },
  ],
};

// A hand-written Standard Schema: the library needs no schema dependency.
const schema: FormSchema = {
  '~standard': {
    version: 1, vendor: 'test',
    validate(v) {
      const o = v as Record<string, string>;
      return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(o.email ?? '')
        ? { value: o }
        : { issues: [{ message: 'Email needs a domain', path: ['email'] }] };
    },
  },
};

const fill = async (u: ReturnType<typeof userEvent.setup>, email = 'jo@example.com') => {
  await u.type(screen.getByLabelText('First Name'), 'Jo');
  await u.type(screen.getByLabelText('Email'), email);
  await u.selectOptions(screen.getByLabelText('State'), 'AZ');
};

describe('<Form> rendering', () => {
  it('renders title, labelled fields, grid spans and button text', () => {
    const { container } = render(<Form config={config} />);
    expect(screen.getByText('Welcome!')).toBeTruthy();
    expect(screen.getByLabelText('First Name').getAttribute('required')).not.toBeNull();
    expect(screen.getByLabelText('First Name').getAttribute('minlength')).toBe('2');
    expect(screen.getByRole('button', { name: 'Send' })).toBeTruthy();
    expect(container.querySelectorAll('.sm\\:col-span-6').length).toBe(2);
    expect(container.querySelector<HTMLInputElement>('input[name=ref]')!.value).toBe('abc');
    expect((screen.getByLabelText('State') as HTMLSelectElement).options.length).toBe(3);
    expect(container.querySelector('fieldset legend')!.textContent).toBe('Pets');
  });

  it('does not use kwesforms attributes or noValidate', () => {
    const { container } = render(<Form config={config} />);
    const form = container.querySelector('form')!;
    expect(form.hasAttribute('novalidate')).toBe(false);
    expect(form.hasAttribute('mode')).toBe(false);
    expect(container.querySelector('[rules]')).toBeNull();
  });

  it('renders the disclaimer as text unless HTML is allowed', () => {
    const { container, rerender } = render(<Form config={config} />);
    expect(container.querySelector('a')).toBeNull();
    rerender(<Form config={config} allowHtmlDisclaimer />);
    expect(container.querySelector('a')?.getAttribute('href')).toBe('/terms');
  });

  it('accepts legacy kwesforms rules and the `data` prop', () => {
    render(<Form data={{ fields: [{ type: 'text', name: 'pw', label: 'Password', rules: 'required|min:8' }] }} />);
    const el = screen.getByLabelText('Password');
    expect(el.hasAttribute('required')).toBe(true);
    expect(el.getAttribute('minlength')).toBe('8');
    expect(el.hasAttribute('rules')).toBe(false);
  });

  it('applies presets as default values', () => {
    render(<Form config={config} presets={[{ first_name: 'Ada' }]} />);
    expect((screen.getByLabelText('First Name') as HTMLInputElement).value).toBe('Ada');
  });
});

describe('<Form> validation and submit', () => {
  it('blocks submit on native constraint failure and shows the browser message inline', async () => {
    const onSubmit = vi.fn(); const u = userEvent.setup();
    render(<Form config={config} onSubmit={onSubmit} />);
    await u.click(screen.getByRole('button', { name: 'Send' }));
    await waitFor(() => expect(screen.getAllByRole('alert').length).toBeGreaterThan(0));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByLabelText('First Name').getAttribute('aria-invalid')).toBe('true');
  });

  it('submits FormData values (arrays for repeated names)', async () => {
    const onSubmit = vi.fn(); const u = userEvent.setup();
    render(<Form config={config} onSubmit={onSubmit} />);
    await fill(u);
    await u.click(screen.getByLabelText('Cat'));
    await u.click(screen.getByLabelText('Dog'));
    await u.click(screen.getByRole('button', { name: 'Send' }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit.mock.calls[0][0]).toEqual({ first_name: 'Jo', email: 'jo@example.com', state: 'AZ', pets: ['cat', 'dog'], ref: 'abc' });
  });

  it('runs a Standard Schema after native validation and maps issues to fields', async () => {
    const onSubmit = vi.fn(); const u = userEvent.setup();
    render(<Form config={config} schema={schema} onSubmit={onSubmit} />);
    await fill(u, 'a@b'); // valid for the browser, rejected by the schema
    await u.click(screen.getByRole('button', { name: 'Send' }));
    expect(await screen.findByText('Email needs a domain')).toBeTruthy();
    expect(screen.getByLabelText('Email').getAttribute('aria-invalid')).toBe('true');
    expect(onSubmit).not.toHaveBeenCalled();

    await u.clear(screen.getByLabelText('Email'));
    await u.type(screen.getByLabelText('Email'), 'jo@example.com');
    expect(screen.queryByText('Email needs a domain')).toBeNull(); // cleared on input
    await u.click(screen.getByRole('button', { name: 'Send' }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
  });

  it('shows success message and disables the button while submitting', async () => {
    let release!: () => void;
    const onSubmit = vi.fn(() => new Promise<void>((r) => { release = r; }));
    const u = userEvent.setup();
    render(<Form config={config} onSubmit={onSubmit} />);
    await fill(u);
    await u.click(screen.getByRole('button', { name: 'Send' }));
    await waitFor(() => expect((screen.getByRole('button', { name: 'Send' }) as HTMLButtonElement).disabled).toBe(true));
    release();
    expect(await screen.findByText('Thanks!')).toBeTruthy();
  });

  it('shows a thrown submit error', async () => {
    const u = userEvent.setup();
    render(<Form config={config} onSubmit={() => { throw new Error('Server said no'); }} />);
    await fill(u);
    await u.click(screen.getByRole('button', { name: 'Send' }));
    expect(await screen.findByText('Server said no')).toBeTruthy();
  });

  it('enforces sameAs with the Constraint Validation API', async () => {
    const onSubmit = vi.fn(); const u = userEvent.setup();
    render(<Form onSubmit={onSubmit} config={{ fields: [
      { type: 'password', name: 'password', label: 'Password', required: true },
      { type: 'password', name: 'confirm', label: 'Confirm', required: true, sameAs: 'password' },
    ] }} />);
    await u.type(screen.getByLabelText('Password'), 'secret123');
    await u.type(screen.getByLabelText('Confirm'), 'nope');
    expect((screen.getByLabelText('Confirm') as HTMLInputElement).validity.customError).toBe(true);
    await u.click(screen.getByRole('button', { name: 'Submit' }));
    expect(onSubmit).not.toHaveBeenCalled();
    await u.clear(screen.getByLabelText('Confirm'));
    await u.type(screen.getByLabelText('Confirm'), 'secret123');
    expect((screen.getByLabelText('Confirm') as HTMLInputElement).validity.valid).toBe(true);
  });

  describe('onSuccess / onError', () => {
    it('calls onSuccess with onSubmit\'s result and the values, only after it resolves', async () => {
      const order: string[] = [];
      const onSubmit = vi.fn(async () => { order.push('submit'); return { id: 42 }; });
      const onSuccess = vi.fn(() => { order.push('success'); });
      const u = userEvent.setup();
      render(<Form config={config} onSubmit={onSubmit} onSuccess={onSuccess} />);
      await fill(u);
      await u.click(screen.getByRole('button', { name: 'Send' }));
      await waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1));
      expect(onSuccess).toHaveBeenCalledWith({ id: 42 }, expect.objectContaining({ email: 'jo@example.com', state: 'AZ' }));
      expect(order).toEqual(['submit', 'success']);
    });

    it('does not call onSuccess or onError when validation fails', async () => {
      const onSuccess = vi.fn(); const onError = vi.fn(); const u = userEvent.setup();
      render(<Form config={config} schema={schema} onSubmit={vi.fn()} onSuccess={onSuccess} onError={onError} />);
      await fill(u, 'a@b');
      await u.click(screen.getByRole('button', { name: 'Send' }));
      await screen.findByText('Email needs a domain');
      expect(onSuccess).not.toHaveBeenCalled();
      expect(onError).not.toHaveBeenCalled();
    });

    it('calls onError (not onSuccess) when onSubmit throws', async () => {
      const boom = new Error('Server said no');
      const onSuccess = vi.fn(); const onError = vi.fn(); const u = userEvent.setup();
      render(<Form config={config} onSubmit={() => { throw boom; }} onSuccess={onSuccess} onError={onError} />);
      await fill(u);
      await u.click(screen.getByRole('button', { name: 'Send' }));
      await waitFor(() => expect(onError).toHaveBeenCalledWith(boom, expect.any(Object)));
      expect(onSuccess).not.toHaveBeenCalled();
    });

    it('resets the form on success only when asked', async () => {
      const u = userEvent.setup();
      const { rerender } = render(<Form config={config} onSubmit={vi.fn()} onSuccess={vi.fn()} />);
      await fill(u);
      await u.click(screen.getByRole('button', { name: 'Send' }));
      await screen.findByText('Thanks!');
      expect((screen.getByLabelText('First Name') as HTMLInputElement).value).toBe('Jo'); // kept by default

      rerender(<Form config={config} onSubmit={vi.fn()} resetOnSuccess />);
      await u.click(screen.getByRole('button', { name: 'Send' }));
      await waitFor(() => expect((screen.getByLabelText('First Name') as HTMLInputElement).value).toBe(''));
    });

    it('a throwing onSuccess is reported but does not flip the submission to an error', async () => {
      const u = userEvent.setup();
      const reported: string[] = [];
      const onWindowError = (e: ErrorEvent) => { reported.push(e.error?.message ?? e.message); e.preventDefault(); };
      window.addEventListener('error', onWindowError);
      const onSuccess = vi.fn(() => { throw new Error('redirect failed'); });
      render(<Form config={config} onSubmit={vi.fn()} onSuccess={onSuccess} />);
      await fill(u);
      await u.click(screen.getByRole('button', { name: 'Send' }));
      await waitFor(() => expect(onSuccess).toHaveBeenCalled());
      window.removeEventListener('error', onWindowError);
      expect(reported).toContain('redirect failed');
      expect(screen.queryByText('redirect failed')).toBeNull();
      expect(screen.getByText('Thanks!')).toBeTruthy();
    });
  });
});
