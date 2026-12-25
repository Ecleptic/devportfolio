// Builds the site from resume.json into a temp folder and checks the result.
// Run: npm test (no dependencies).
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

const site = new URL('..', import.meta.url).pathname;
const resume = JSON.parse(readFileSync(join(site, '..', 'resume.json'), 'utf8'));

function build(data) {
  const dir = mkdtempSync(join(tmpdir(), 'cg-site-'));
  const input = join(dir, 'resume.json');
  writeFileSync(input, JSON.stringify(data));
  execFileSync(process.execPath, [join(site, 'build.mjs'), '--out', join(dir, 'out'), '--resume', input], {
    env: { ...process.env, BUILD_DATE: '2026-12-01T00:00:00Z' },
  });
  return join(dir, 'out');
}

const out = build(resume);
const html = readFileSync(join(out, 'index.html'), 'utf8');
const visible = (h) => h !== 'all' && h !== 'site';

test('writes the home page, every shown project page, and the shared files', () => {
  for (const file of ['index.html', '404.html', 'edition.js', 'fonts/LICENSES.txt', 'fonts/young-serif-normal-400.woff2']) {
    assert.ok(existsSync(join(out, file)), file);
  }
  const extras = JSON.parse(readFileSync(join(site, 'content', 'extras.json'), 'utf8'));
  const shown = resume.projects.projects.filter((p) => visible(p.hidden) && !extras.projects[p.name]?.hideOnSite);
  for (const p of shown) {
    assert.ok(html.includes(`>${p.name}</h3>`), `${p.name} card`);
  }
  assert.ok(existsSync(join(out, 'projects', 'codex-reader', 'index.html')));
});

test('leaves out what Sanity hides from the site', () => {
  for (const job of resume.work.jobs.filter((j) => !visible(j.hidden))) {
    assert.ok(!html.includes(job.company), job.company);
  }
  for (const p of resume.projects.projects.filter((x) => !visible(x.hidden))) {
    assert.ok(!html.includes(`>${p.name}<`), p.name);
  }
});

test('shows every visible job, newest first, as in Sanity', () => {
  const companies = resume.work.jobs.filter((j) => visible(j.hidden)).map((j) => j.company);
  const positions = companies.map((c) => html.indexOf(`<strong>${c}</strong>`));
  assert.ok(positions.every((p) => p > -1));
  assert.deepEqual([...positions].sort((a, b) => a - b), positions);
});

test('work comes before projects on the home page', () => {
  assert.ok(html.indexOf('id="work"') < html.indexOf('id="made"'));
});

test('credits the Storyteller fork on the Codex Reader page', () => {
  const page = readFileSync(join(out, 'projects', 'codex-reader', 'index.html'), 'utf8');
  assert.match(page, /fork of the open-source Storyteller app/);
});

test('uses no em or en dashes in the copy', () => {
  for (const file of ['index.html', 'projects/codex-reader/index.html', 'projects/homelab/index.html']) {
    assert.doesNotMatch(readFileSync(join(out, file), 'utf8'), /[–—]/, file);
  }
});

test('escapes text from the CMS', () => {
  const data = structuredClone(resume);
  data.work.jobs[0].summary = '<script>alert(1)</script>';
  const page = readFileSync(join(build(data), 'index.html'), 'utf8');
  assert.ok(!page.includes('<script>alert(1)</script>'));
  assert.ok(page.includes('&lt;script&gt;'));
});

test('only uses images from public/images or the Sanity CDN', () => {
  const data = structuredClone(resume);
  const p = data.projects.projects.find((x) => visible(x.hidden) && !['Codex Reader', 'Vertical Solitaire', 'Interval Timer', 'Homelab'].includes(x.name)) || data.projects.projects[2];
  p.icon = 'https://evil.example/icon.png';
  p.image = 'javascript:alert(1)';
  const page = readFileSync(join(build(data), 'index.html'), 'utf8');
  assert.ok(!page.includes('evil.example'));
  assert.ok(!page.includes('javascript:'));
});

test('a project with no extras still gets a card and a page', () => {
  const data = structuredClone(resume);
  data.projects.projects.push({ name: 'Brand New Thing', description: 'Something new.', highlights: ['One'] });
  const dir = build(data);
  assert.ok(readFileSync(join(dir, 'index.html'), 'utf8').includes('>Brand New Thing</h3>'));
  assert.ok(existsSync(join(dir, 'projects', 'brand-new-thing', 'index.html')));
});

test('draws the first frame with no stylesheet or font host to wait on', () => {
  for (const file of ['index.html', 'projects/codex-reader/index.html', '404.html']) {
    const page = readFileSync(join(out, file), 'utf8');
    const head = page.slice(0, page.indexOf('</head>'));
    assert.doesNotMatch(head, /<link[^>]+rel="stylesheet"/, `${file}: no external stylesheet`);
    assert.doesNotMatch(page, /fonts\.(googleapis|gstatic)\.com/, `${file}: no Google Fonts`);
    for (const ed of ['margins', 'glossary', 'patch-notes']) assert.ok(head.includes(`<style id="ed-${ed}"`), `${file}: ${ed} styles inline`);
    assert.ok(head.includes('<style id="ed-margins">'), `${file}: Margins shows without JavaScript`);
    const pick = head.indexOf("r.setAttribute('data-edition', pick)");
    assert.ok(pick > -1 && pick > head.indexOf('<style id="ed-patch-notes"'), `${file}: picker runs after the styles, before the body`);
    assert.doesNotMatch(head, /<script src=(?![^>]*defer)/, `${file}: no blocking external script`);
  }
});

test('every font file the pages name is shipped', () => {
  const page = readFileSync(join(out, 'index.html'), 'utf8');
  const files = [...page.matchAll(/url\(fonts\/([^)]+)\)/g)].map((m) => m[1]);
  assert.ok(files.length >= 13);
  for (const f of files) assert.ok(existsSync(join(out, 'fonts', f)), f);
});

test('leaves out a project that extras hide, with no page or link to it', () => {
  const extras = JSON.parse(readFileSync(join(site, 'content', 'extras.json'), 'utf8'));
  const hidden = Object.entries(extras.projects).filter(([, x]) => x.hideOnSite);
  assert.ok(hidden.some(([name]) => name === 'Interval Timer'));
  const pages = ['index.html', ...resume.projects.projects.filter((p) => visible(p.hidden) && !extras.projects[p.name]?.hideOnSite).map((p) => `projects/${extras.projects[p.name]?.slug}/index.html`).filter((f) => !f.includes('undefined'))];
  for (const [name, x] of hidden) {
    assert.ok(!existsSync(join(out, 'projects', x.slug)), `${name}: no page`);
    for (const f of pages) {
      const page = readFileSync(join(out, f), 'utf8');
      assert.ok(!page.includes(`projects/${x.slug}/`), `${f}: no link to ${name}`);
      assert.ok(!page.includes(`>${name}<`) && !page.includes(`${name} →`), `${f}: no ${name}`);
    }
  }
});

test('the Konami code brings back the HIRE ME snow, and no joke line shows', () => {
  const js = readFileSync(join(out, 'edition.js'), 'utf8');
  assert.match(js, /'HIRE', 'ME'/);
  assert.match(html, /\.hire i\{/);
  assert.doesNotMatch(html, /Known issues/);
  assert.doesNotMatch(html, /unfound by most visitors/);
  assert.doesNotMatch(html, /can change it by entering/);
});

test('the footer has the edition buttons but no edition label', () => {
  for (const file of ['index.html', 'projects/codex-reader/index.html', '404.html']) {
    const page = readFileSync(join(out, file), 'utf8');
    assert.doesNotMatch(page, /comes in three editions/, file);
    assert.doesNotMatch(page, /Hand-built, no frameworks/, file);
    assert.doesNotMatch(page, /self-portrait/, file);
    assert.match(page, /images\/pachi\.svg/, file);
    assert.doesNotMatch(page, /Say hi/, file);
    assert.match(page, /data-ed="patch-notes">Patch Notes<\/button>/, file);
  }
});
