import { spawnSync } from 'node:child_process';

const npxCmd = process.platform === 'win32' ? 'npx.cmd' : 'npx';
const result = spawnSync(npxCmd, ['next', 'build', '--webpack'], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
  env: {
    ...process.env,
    TAURI_BUILD: '1',
  },
});

if (result.error) {
  console.error('Failed to run Next.js static export for Tauri:', result.error);
  process.exit(1);
}

process.exit(result.status ?? 1);
