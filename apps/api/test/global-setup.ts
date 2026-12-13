import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

let dir = '';

/** Applique les VRAIES migrations (wrangler, D1 local) dans un dossier temporaire partagé avec les tests. */
export default function setup() {
  dir = mkdtempSync(join(tmpdir(), 'yodina-d1-'));
  const cwd = resolve(__dirname, '..');
  execFileSync(
    'npx',
    ['wrangler', 'd1', 'migrations', 'apply', 'yodina', '--local', '--persist-to', dir],
    { cwd, stdio: 'pipe', env: { ...process.env, WRANGLER_SEND_METRICS: 'false', CI: '1' } },
  );
  process.env.YODINA_TEST_D1_DIR = dir;
  return () => rmSync(dir, { recursive: true, force: true });
}
