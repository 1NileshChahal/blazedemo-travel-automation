// Runs the JMeter load test in non-GUI mode and generates the HTML dashboard.
// Finds JMeter via the JMETER_HOME environment variable, or `jmeter` on PATH.
// Extra args are passed through, e.g.: npm run test:perf -- -Jusers=20 -Jloops=3
import { spawnSync } from 'node:child_process';
import { rmSync, mkdirSync, existsSync } from 'node:fs';
import path from 'node:path';

const dir = path.resolve('performance-tests/jmeter');
const results = path.join(dir, 'results');
rmSync(results, { recursive: true, force: true });
mkdirSync(results, { recursive: true });

const isWin = process.platform === 'win32';
const home = process.env.JMETER_HOME;
const bin = home ? path.join(home, 'bin', isWin ? 'jmeter.bat' : 'jmeter') : 'jmeter';
if (home && !existsSync(bin)) {
  console.error(`JMeter not found at ${bin}. Check JMETER_HOME.`);
  process.exit(1);
}

const args = [
  '-n',
  '-t', path.join(dir, 'BlazeDemo-Booking-LoadTest.jmx'),
  '-l', path.join(results, 'results.jtl'),
  '-j', path.join(results, 'jmeter.log'),
  '-e', '-o', path.join(results, 'html-report'),
  ...process.argv.slice(2),
];

const run = spawnSync(bin, args, { stdio: 'inherit', cwd: dir, shell: isWin });
if (run.status === 0) console.log(`\nHTML dashboard: ${path.join(results, 'html-report', 'index.html')}`);
process.exit(run.status ?? 1);
