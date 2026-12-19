// Runs the self-contained bundle in jsdom exactly as a <script> tag would: no bundler, no import map, no <link>.
import { readFileSync } from 'node:fs';
import { JSDOM, VirtualConsole } from 'jsdom';

const root = new URL('../', import.meta.url);
const code = readFileSync(new URL('dist/standalone/dynamic-forms.js', root), 'utf8');
const config = JSON.parse(readFileSync(new URL('_examples/contact.json', root), 'utf8'));

const fail = (msg) => { console.error(`standalone bundle: ${msg}`); process.exit(1); };

if (/^\s*import[\s{*]/m.test(code) || /\bfrom\s*["'](react|react-dom|zod)/.test(code)) fail('contains bare imports; it is not self-contained');
if (/\bprocess\.env\b/.test(code)) fail('references process.env, which does not exist in browsers');

const dom = new JSDOM(
  `<!doctype html><html><head></head><body>
     <div id="a" data-form-id="contact" data-location="/forms/contact.json" data-presets='[{"source":"pricing"}]'></div>
   </body></html>`,
  { runScripts: 'outside-only', pretendToBeVisual: true, url: 'http://localhost/', virtualConsole: new VirtualConsole() }, // console output (React logs the deliberate bad config) is dropped
);
const { window } = dom;
const requested = [];
window.fetch = async (url) => { requested.push(String(url)); return { ok: true, status: 200, json: async () => config }; };
window.addEventListener('error', (e) => fail(`uncaught error: ${e.message}`));

await new Promise((r) => window.addEventListener('load', r));
window.eval(code);

const until = async (fn, what) => {
  for (let i = 0; i < 100; i++) { const v = fn(); if (v) return v; await new Promise((r) => setTimeout(r, 20)); }
  fail(`timed out waiting for ${what}`);
};

const form = await until(() => window.document.querySelector('form'), 'the form to mount');
const doc = window.document;

if (typeof window.DynamicForms?.mountForms !== 'function') fail('window.DynamicForms.mountForms is missing');
if (requested.join() !== '/forms/contact.json') fail(`unexpected requests: ${requested.join()}`);

const style = doc.querySelector('style[data-dynamic-forms]');
if (!style || !style.textContent.includes('col-span-12') || !style.textContent.includes('tailwindcss')) fail('Tailwind CSS was not injected');
if (doc.querySelectorAll('style[data-dynamic-forms]').length !== 1) fail('CSS injected more than once');

if (!form.querySelector('label[for]') || !doc.querySelector('input[name=first_name][required][minlength="2"]')) fail('fields were not rendered with native constraints');
if (doc.querySelector('input[name=source]')?.value !== 'pricing') fail('data-presets was not applied');
if (form.hasAttribute('novalidate')) fail('native validation is disabled');

// native validation blocks an empty submit and shows inline messages
await new Promise((r) => setTimeout(r, 100)); // let React flush effects (the `invalid` listener attaches there)
doc.querySelector('button[type=submit]').click();
await until(() => doc.querySelectorAll('[role=alert]').length > 0, 'inline validation messages');
if (doc.activeElement?.name !== 'first_name') fail(`focus should move to the first invalid field, got ${doc.activeElement?.name}`);

// a bad config fails loudly, not silently
window.fetch = async () => ({ ok: true, status: 200, json: async () => ({ fields: [{ type: 'text' }] }) });
const second = doc.createElement('div');
second.dataset.formId = 'bad'; second.dataset.location = '/bad.json';
doc.body.appendChild(second);
window.DynamicForms.mountForms(doc.body);
const alert = await until(() => second.querySelector('[role=alert]'), 'the config error message');
if (!/Invalid form config/.test(alert.textContent)) fail(`config error not shown: ${alert.textContent}`);

console.log(`standalone OK: ${(code.length / 1024).toFixed(0)} kB, form mounted, CSS injected, validation + config errors work`);
window.close();
process.exit(0);
