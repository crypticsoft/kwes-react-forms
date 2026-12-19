// Guards the published entry: every runtime export that index.d.ts promises must exist in dist/index.js.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const dist = new URL('../dist/', import.meta.url);
const mod = await import(new URL('index.js', dist).href);

const expected = [
  'Form', 'useNativeForm', 'FieldShell', 'getNativeProps', 'fieldClasses',
  'normalizeConfig', 'rulesToConstraints', 'applyPresets',
  'validateConfig', 'assertValidConfig', 'configSchema', 'formatIssues', 'ConfigError', 'BUILT_IN_TYPES',
];
const missing = expected.filter((k) => !(k in mod));
if (missing.length) {
  console.error(`dist/index.js is missing exports: ${missing.join(', ')}`);
  process.exit(1);
}

// every value export declared in index.d.ts must exist at runtime
const dts = readFileSync(new URL('index.d.ts', dist), 'utf8');
const declared = [...dts.matchAll(/^export \{([^}]+)\} from/gm)].flatMap((m) => m[1].split(',').map((s) => s.trim().replace(/^.* as /, '')).filter(Boolean));
const absent = declared.filter((k) => !(k in mod));
if (absent.length) {
  console.error(`index.d.ts declares exports that dist/index.js does not have: ${absent.join(', ')}`);
  process.exit(1);
}

// the config validator must actually run from the built bundle
const issues = mod.validateConfig({ fields: [{ type: 'text', name: 'a' }] });
if (issues.length !== 1) { console.error('built validateConfig misbehaved', issues); process.exit(1); }

// the module loader must keep React/ReactDOM/zod external (bundling a second react-dom breaks apps with another React version)
const loader = readFileSync(new URL('entry-loader.js', dist), 'utf8');
const imports = [...loader.matchAll(/(?:from|import)\s*"([^"]+)"/g)].map((m) => m[1]);
const bare = [...new Set(imports.filter((s) => !s.startsWith('.')))];
const unexpected = bare.filter((s) => !/^(react|react-dom|zod)(\/|$)/.test(s));
if (unexpected.length) { console.error(`entry-loader.js imports unexpected packages: ${unexpected.join(', ')}`); process.exit(1); }
if (!bare.some((s) => s.startsWith('react-dom/'))) { console.error('entry-loader.js must import react-dom/client (external), but does not'); process.exit(1); }
if (loader.length > 20_000) { console.error(`entry-loader.js is ${(loader.length / 1024).toFixed(0)} kB: React DOM is probably bundled in again`); process.exit(1); }

console.log(`dist OK: ${expected.length} required exports present, ${declared.length} declared value exports verified (${fileURLToPath(dist)})`);
