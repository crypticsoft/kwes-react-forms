import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import Form from '../components/Form';
import type { FormConfig, FormSchema } from '../types';
import contact from '../../_examples/contact.json';
import { contactSchema } from '../../_examples/contact.schema';

const meta = {
  title: 'Form',
  component: Form,
  args: { onSubmit: fn() },
  decorators: [(Story) => <div style={{ maxWidth: 640 }}><Story /></div>],
} satisfies Meta<typeof Form>;
export default meta;
type Story = StoryObj<typeof meta>;

/** The shipped example (`_examples/contact.json`): groups, sizes, every common field type. */
export const ContactExample: Story = { args: { config: contact as FormConfig } };

const config: FormConfig = {
  title: 'Contact us',
  fields: [
    { group: [
      { size: 6, field: { type: 'text', name: 'name', label: 'Name', required: true, minLength: 2 } },
      { size: 6, field: { type: 'email', name: 'email', label: 'Email', required: true } },
    ] },
    { type: 'select', name: 'topic', label: 'Topic', required: true, options: { Sales: 'sales', Support: 'support' } },
    { type: 'textarea', name: 'message', label: 'Message', maxLength: 500, help: 'Up to 500 characters' },
    { type: 'checkbox', name: 'terms', label: 'I accept the terms', required: true },
  ],
};

export const NativeValidation: Story = {
  args: { config },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Submit' }));
    await expect(canvas.getAllByRole('alert').length).toBeGreaterThan(0);
    await expect(args.onSubmit).not.toHaveBeenCalled();
  },
};

const schema: FormSchema = {
  '~standard': {
    version: 1,
    vendor: 'story',
    validate: (v) => {
      const email = String((v as Record<string, unknown>).email ?? '');
      return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ? { value: v } : { issues: [{ message: 'Email needs a domain (a@b.co)', path: ['email'] }] };
    },
  },
};

/** `a@b` passes the browser's email check; the Standard Schema rejects it. */
export const WithStandardSchema: Story = { args: { config, schema } };

/** `_examples/contact.json` + a Zod schema: native checks first, then cross-field rules and typed output. Choose "Phone" and leave the phone empty. */
export const ContactWithZodSchema: Story = { args: { config: contact as FormConfig, schema: contactSchema } };
