import { execFileSync, spawnSync } from 'node:child_process';
import { readdir, readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';

const rules = [
  ['private key', /-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY-----/],
  ['AWS access key', /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/],
  ['GitHub token', /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,})\b/],
  ['API token', /\b(?:sk-(?:proj-)?[A-Za-z0-9_-]{25,}|sk_live_[A-Za-z0-9]{16,}|xox[baprs]-[A-Za-z0-9-]{12,}|AIza[A-Za-z0-9_-]{35})\b/],
  ['credential-bearing URL', /\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis):\/\/[^\s:'"]+:[^\s@'"]+@/i],
  ['literal credential assignment', /\b(?:[\w-]*[_-])?(?:api[_-]?key|secret(?:[_-]?key)?|access[_-]?token|password|client[_-]?secret)\s*["']?\s*[:=]\s*["'][A-Za-z0-9!$%+_.:/@=-]{12,}["']/i],
];

async function buildFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const paths = await Promise.all(entries.map((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? buildFiles(path) : path;
  }));
  return paths.flat();
}

async function scan() {
  const tracked = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' }).split('\0').filter(Boolean);
  const files = [...new Set([...tracked, ...await buildFiles('dist')])];
  let findings = 0;
  for (const path of files) {
    const info = await stat(path).catch((error) => {
      if (error.code !== 'ENOENT') throw error;
    });
    if (!info?.isFile()) continue;
    const bytes = await readFile(path);
    if (bytes.includes(0)) continue;
    const contents = bytes.toString('utf8');
    for (const [label, pattern] of rules) {
      if (pattern.test(contents)) {
        // Do not report matching text, even if the match is a false positive.
        console.error(`Credential scan: FAIL (${label}, file #${files.indexOf(path) + 1})`);
        findings++;
      }
    }
  }
  console.log(`Credential scan: ${findings ? 'FAIL' : 'PASS'} (${files.length} paths, ${findings} matches)`);
  return findings === 0;
}

function audit(scope, extraArgs = []) {
  const result = spawnSync('npm', ['audit', '--json', '--audit-level=high', ...extraArgs], { encoding: 'utf8' });
  let report;
  try {
    report = JSON.parse(result.stdout);
  } catch {
    console.error(`Dependency audit (${scope}): FAIL (registry audit unavailable)`);
    return false;
  }
  if (!report.vulnerabilities || report.error) {
    console.error(`Dependency audit (${scope}): FAIL (registry audit unavailable)`);
    return false;
  }
  const high = Object.values(report.vulnerabilities).filter(({ severity }) => ['high', 'critical'].includes(severity));
  console.log(`Dependency audit (${scope}): ${high.length ? 'FAIL' : 'PASS'} (${high.length} high/critical packages)`);
  for (const { name, severity, via } of high) {
    const advisories = via.map((advisory) => typeof advisory === 'string' ? advisory : advisory.url).filter(Boolean);
    console.log(`  ${name} (${severity}) ${advisories.join(', ')}`);
  }
  return high.length === 0;
}

const results = [
  await scan(),
  audit('all locked dependencies'),
  audit('production dependency tree', ['--omit=dev']),
];
if (results.includes(false)) process.exitCode = 1;
