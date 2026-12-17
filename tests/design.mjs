import {
  rmSync,
  cpSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
  mkdtempSync,
} from 'node:fs';
import { execFileSync } from 'node:child_process';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';

const engine =
  process.env.QA_ENGINE || join(homedir(), 'Documents/qa_automation-1');
const browser = await chromium.launch();
const css = readFileSync('src/styles.css', 'utf8');
try {
  for (const theme of ['light', 'dark']) {
    // The engine edits its scan target. Always use a disposable copy.
    const dir = mkdtempSync(join(tmpdir(), 'christmas-qa-'));
    cpSync('src', join(dir, 'src'), { recursive: true });
    mkdirSync(join(dir, 'qa'));
    const config = JSON.parse(
      readFileSync(join(engine, 'qa/config.json'), 'utf8')
    );
    config.project.name = 'Christmas card / ' + theme + ' (offline)';
    config.paths.tokensCss = 'tokens.css';
    writeFileSync(join(dir, 'qa/config.json'), JSON.stringify(config));
    writeFileSync(
      join(dir, 'qa/sample-figma-comments.json'),
      '{"comments":[]}'
    );
    const page = await browser.newPage({ colorScheme: theme });
    await page.addStyleTag({ content: css });
    const palette = await page.evaluate(() => {
      const probe = document.createElement('span');
      document.body.append(probe);
      return ['bg', 'ink', 'muted', 'green']
        .map((name) => {
          probe.style.color = 'var(--' + name + ')';
          const rgb = getComputedStyle(probe).color.match(/\d+/g);
          return (
            '--' +
            (name === 'muted'
              ? 'ink-muted'
              : name === 'green'
                ? 'accent'
                : name) +
            ': #' +
            rgb.map((n) => Number(n).toString(16).padStart(2, '0')).join('') +
            ';'
          );
        })
        .join('\n');
    });
    writeFileSync(
      join(dir, 'tokens.css'),
      css + '\n:root {\n' + palette + '\n}'
    );
    execFileSync(process.execPath, [join(engine, 'qa/qa.mjs')], {
      env: { ...process.env, QA_PROJECT: dir, QA_TOKENS: 'tokens.css' },
      stdio: 'inherit',
    });
    const json = (name) =>
      JSON.parse(readFileSync(join(dir, 'qa/out', name + '.json'), 'utf8'));
    const audit = json('a11y');
    console.log(
      theme,
      audit.contrast.pairs.map((p) => [p.text, p.ratio])
    );
    if (json('scan-before').total || !audit.pass || audit.contrast.total < 3)
      process.exitCode = 1;
    mkdirSync('qa-reports', { recursive: true });
    cpSync(join(dir, 'design-qa-report.xlsx'), 'qa-reports/' + theme + '.xlsx');
    await page.close();
    rmSync(dir, { recursive: true, force: true });
  }
} finally {
  await browser.close();
}
