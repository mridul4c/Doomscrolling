// Runs the time-zone-sensitive tests once per zone: Node reads TZ at process start.
import { spawnSync } from 'node:child_process';

const zones = ['America/New_York', 'Australia/Sydney', 'Europe/London', 'Asia/Kolkata'];
let failed = false;

for (const zone of zones) {
  console.log(`\n=== TZ=${zone} ===`);
  const result = spawnSync('npx', ['jest', '-c', 'jest.tz.config.js', '--silent'], {
    env: { ...process.env, TZ: zone },
    stdio: 'inherit',
  });
  if (result.status !== 0) failed = true;
}
process.exit(failed ? 1 : 0);
