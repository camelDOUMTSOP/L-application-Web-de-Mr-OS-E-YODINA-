// Démarre l'API locale pour les tests e2e : base D1 locale neuve, migrations, admin de test.
import { execFileSync, spawn } from 'node:child_process';
import { rmSync } from 'node:fs';
import { resolve } from 'node:path';

const api = resolve(import.meta.dirname, '../apps/api');
const state = resolve(import.meta.dirname, '../.e2e-state');
rmSync(state, { recursive: true, force: true });
const env = { ...process.env, WRANGLER_SEND_METRICS: 'false', CI: '1' };
const run = (...args) => execFileSync('npx', ['wrangler', ...args], { cwd: api, env, stdio: 'inherit' });

run('d1', 'migrations', 'apply', 'yodina', '--local', '--persist-to', state);
run('d1', 'execute', 'yodina', '--local', '--persist-to', state, '--file', 'seeds/dev-admin.sql');

const vars = {
  ENVIRONMENT: 'development',
  PUBLIC_SITE_URL: 'http://localhost:4173',
  ADMIN_SITE_URL: 'http://localhost:4174',
  TURNSTILE_BYPASS: 'true',
  DEV_ADMIN_EMAIL: 'dev-admin@yodina.local',
  APP_SECRET: 'e2e-secret-0123456789abcdef0123456789',
  EMAIL_FROM: 'YODINA <noreply@example.test>',
  CONTACT_NOTIFY_EMAIL: '',
};
const args = ['wrangler', 'dev', '--port', '8787', '--persist-to', state, ...Object.entries(vars).flatMap(([k, v]) => ['--var', `${k}:${v}`])];
const child = spawn('npx', args, { cwd: api, env, stdio: 'inherit' });
child.on('exit', (code) => process.exit(code ?? 0));
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => child.kill(sig));
