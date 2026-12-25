#!/usr/bin/env node
// Builds camerongreens.com as plain HTML from resume.json (exported from Sanity).
// No framework and no dependencies: one shared page structure, three stylesheets
// (Margins, Glossary, Patch Notes), all inline in each page; src/pick.js picks one per visit.
//
//   node build.mjs                      writes out/
//   node build.mjs --out dir            writes somewhere else
//   node build.mjs --resume file.json   reads another resume export
//   node build.mjs --explicit-index     links to index.html files (for previews
//                                       served without directory indexes)

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const arg = (name, fallback) => {
  const i = args.indexOf(name);
  return i === -1 ? fallback : args[i + 1];
};
const OUT = resolve(arg('--out', join(here, 'out')));
const RESUME = resolve(arg('--resume', join(here, '..', 'resume.json')));
const EXPLICIT_INDEX = args.includes('--explicit-index');
const BUILT = process.env.BUILD_DATE ? new Date(process.env.BUILD_DATE) : new Date();

const resume = JSON.parse(readFileSync(RESUME, 'utf8'));
const extras = JSON.parse(readFileSync(join(here, 'content', 'extras.json'), 'utf8'));
const localImages = new Map(
  readdirSync(join(here, 'public', 'images'), { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => [entry.name.toLowerCase(), entry.name])
);

// ---------- helpers ----------

const esc = (text = '') =>
  String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// "resume" hides an item from the PDF only; "site" and "all" hide it here.
const onSite = (hidden) => hidden !== 'all' && hidden !== 'site';

const yearOf = (date) => (!date || date === 'Present' ? null : String(date).slice(0, 4));
const span = (start, end) => {
  const a = yearOf(start);
  const b = yearOf(end);
  if (!b) return `${a} to now`;
  return a === b ? a : `${a} to ${b}`;
};
const slugify = (name) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
const lowerFirst = (s) => (s ? s[0].toLowerCase() + s.slice(1) : s);
const firstSentence = (s = '') => (s.match(/^.*?[.!?](\s|$)/) || [s])[0].trim();

// Same rule as the old site: a filename in public/images, or a Sanity CDN image URL.
function imageUrl(value, width, base = '') {
  const source = value?.trim();
  if (!source) return undefined;
  const local = localImages.get(source.toLowerCase());
  if (local) return `${base}images/${encodeURIComponent(local)}`;
  try {
    const url = new URL(source);
    if (
      url.protocol === 'https:' &&
      url.hostname === 'cdn.sanity.io' &&
      !url.port &&
      !url.username &&
      !url.password &&
      /^\/images\/[^/]+\/[^/]+\/[^/]+$/.test(url.pathname)
    ) {
      if (width) {
        url.searchParams.set('w', String(width));
        url.searchParams.set('q', '85');
        url.searchParams.set('auto', 'format');
        url.searchParams.set('fit', 'max');
      }
      return url.href;
    }
  } catch {
    // Unknown names and bad URLs leave the project without a picture.
  }
  return undefined;
}

const hostOf = (url) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
};

function projectLinks(project) {
  const links = project.links || {};
  return [
    { label: hostOf(links.website || project.url || ''), url: links.website || (project.url !== links.github ? project.url : undefined) },
    { label: 'App Store', url: links.ios },
    { label: 'Google Play', url: links.android },
    { label: 'GitHub', url: links.github },
    { label: 'CodePen', url: links.codepen },
  ].filter((link, i, all) => link.url && /^https:\/\//.test(link.url) && all.findIndex((l) => l.url === link.url) === i);
}

// ---------- data ----------

const basics = resume.basics;
const jobs = (resume.work?.jobs || []).filter((job) => onSite(job.hidden));
const since = Math.min(...jobs.map((job) => Number(yearOf(job.startDate))).filter(Boolean));
const years = BUILT.getFullYear() - since;
const monthYear = BUILT.toLocaleString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });

const projects = onSite(resume.projects?.hidden)
  ? (resume.projects?.projects || []).filter((p) => onSite(p.hidden) && !extras.projects[p.name]?.hideOnSite).map((p) => {
      const x = extras.projects[p.name] || {};
      return { ...p, x, slug: x.slug || slugify(p.name) };
    })
  : [];
const alpha = [...projects].sort((a, b) => a.name.localeCompare(b.name));

const page = (path) => (EXPLICIT_INDEX ? `${path}index.html` : path || './');
const home = (base, hash = '') => (base ? `${base}${EXPLICIT_INDEX ? 'index.html' : ''}${hash}` : hash || './');
const projectHref = (base, p) => `${base}${page(`projects/${p.slug}/`)}`;

// ---------- shared pieces ----------

const SVG = {
  asterisk: '<svg class="m asterisk" width="46" height="46" viewBox="0 0 46 46" aria-hidden="true"><path d="M23 4 L23 42 M6 13 L40 33 M6 33 L40 13" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" fill="none"/></svg>',
  squiggle: '<svg class="m squiggle" width="430" height="20" viewBox="0 0 430 20" aria-hidden="true"><path d="M3 13 C 40 4, 72 18, 112 10 S 184 4, 226 12 S 306 18, 348 9 S 406 6, 426 11" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>',
  smallSquiggle: '<svg class="m squiggle" width="380" height="18" viewBox="0 0 380 18" aria-hidden="true"><path d="M3 11 C 40 3, 70 16, 110 9 S 180 3, 220 11 S 300 16, 376 8" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>',
  orn: '<svg class="g orn" width="120" height="24" viewBox="0 0 120 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"><path d="M4 12 H44 M76 12 H116"/><path d="M60 3 C 52 3, 50 12, 60 12 C 70 12, 68 21, 60 21 C 52 21, 50 12, 60 12 C 70 12, 68 3, 60 3 Z"/><circle cx="48" cy="12" r="1.6" fill="currentColor"/><circle cx="72" cy="12" r="1.6" fill="currentColor"/></g></svg>',
  plateOrn: '<svg width="84" height="16" viewBox="0 0 120 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M4 12 H44 M76 12 H116"/><path d="M60 3 C 52 3, 50 12, 60 12 C 70 12, 68 21, 60 21 C 52 21, 50 12, 60 12 C 70 12, 68 3, 60 3 Z"/></g></svg>',
  doc: '<svg class="m docicon" width="44" height="54" viewBox="0 0 44 54" aria-hidden="true"><path d="M4 3 H30 L40 13 V51 H4 Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M30 3 V13 H40" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M10 22 h22 M10 29 h24 M10 36 h18 M10 43 h20" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  rack: (cls) => `<svg class="${cls}" width="96" height="96" viewBox="0 0 96 96" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><rect x="14" y="10" width="68" height="78" rx="3"/><path d="M14 30 H82 M14 50 H82 M14 70 H82 M56 20 H74 M56 40 H74 M56 60 H74 M56 79 H74"/></g><g class="leds"><circle cx="22" cy="20" r="2.6"/><circle cx="22" cy="40" r="2.6"/><circle cx="22" cy="60" r="2.6"/><circle cx="22" cy="79" r="2.6"/></g></svg>`,
  book: '<svg class="m doodle" width="72" height="60" viewBox="0 0 64 52" aria-hidden="true"><path d="M32 12 C 24 6, 12 6, 4 9 L 4 44 C 12 41, 24 41, 32 46 C 40 41, 52 41, 60 44 L 60 9 C 52 6, 40 6, 32 12 Z M32 12 L32 46" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M10 20 h12 M10 26 h14 M10 32 h10 M40 26 v-4 M45 30 v-12 M50 27 v-6 M55 25 v-2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  cards: '<svg class="m doodle" width="72" height="60" viewBox="0 0 64 52" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="6" y="8" width="24" height="34" rx="3" transform="rotate(-10 18 25)"/><rect x="24" y="6" width="24" height="34" rx="3" transform="rotate(8 36 23)"/></g><path d="M36 18 l3 6 l-3 6 l-3 -6 Z" fill="currentColor"/></svg>',
  clock: '<svg class="m doodle" width="72" height="60" viewBox="0 0 64 52" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="32" cy="28" r="19"/><path d="M32 28 V16 M32 28 L41 33 M27 5 h10 M32 5 v4"/></g></svg>',
};

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];


// Everything a page needs to draw is inline in its head: base styles, the
// three editions' styles (Margins on by default, so it shows without
// JavaScript) and the script that picks one. No stylesheet is downloaded
// before the first paint, so there is no unstyled flash on a cold load.
// Fonts are served from /fonts, not Google, and listed in content/fonts.json.
const FONT_FACES = JSON.parse(readFileSync(join(here, 'content', 'fonts.json'), 'utf8'));
const EDITIONS = ['margins', 'glossary', 'patch-notes'];
const BASE_CSS = readFileSync(join(here, 'src', 'base.css'), 'utf8').trim();
const THEME_CSS = Object.fromEntries(EDITIONS.map((ed) => [ed, readFileSync(join(here, 'src', 'themes', `${ed}.css`), 'utf8').trim()]));
const FONT_LOADS = Object.fromEntries(EDITIONS.map((ed) => [ed, FONT_FACES[ed].map((f) => `${f.style} ${f.weight.split(' ')[0]} 1em "${f.family}"`)]));
const PICK_JS = readFileSync(join(here, 'src', 'pick.js'), 'utf8').replace('__FONTS__', JSON.stringify(FONT_LOADS)).trim();
for (const css of [BASE_CSS, ...Object.values(THEME_CSS)]) {
  if (/<\/style/i.test(css)) throw new Error('a stylesheet contains </style>');
}

function fontFaces(base) {
  const seen = new Set();
  const rules = [];
  for (const ed of EDITIONS) {
    for (const f of FONT_FACES[ed]) {
      const key = `${f.family}|${f.style}|${f.weight}`;
      if (seen.has(key)) continue;
      seen.add(key);
      rules.push(`@font-face{font-family:'${f.family}';font-style:${f.style};font-weight:${f.weight};font-display:swap;src:url(${base}fonts/${f.file}) format('woff2');unicode-range:${f.range}}`);
    }
  }
  return rules.join('\n');
}

function styles(base) {
  const themes = EDITIONS.map((ed) => `<style id="ed-${ed}"${ed === 'margins' ? '' : ' media="not all"'}>\n${THEME_CSS[ed]}\n</style>`).join('\n');
  return `<style>\n${fontFaces(base)}\n${BASE_CSS}\n</style>
${themes}
<script>${PICK_JS}</script>
<script>window.__cgFonts=${JSON.stringify(FONT_LOADS)}</script>
<script src="${base}edition.js" defer></script>`;
}

function head({ base, title, description, path }) {
  const meta = resume.metadata || {};
  const site = (meta.siteUrl || 'https://camerongreens.com').replace(/\/$/, '');
  const canonical = `${site}/${path}`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${meta.keywords?.length ? `<meta name="keywords" content="${esc(meta.keywords.join(', '))}">\n` : ''}<meta name="author" content="${esc(basics.name)}">
<link rel="canonical" href="${esc(canonical)}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:site_name" content="${esc(meta.siteName || basics.name)}">
<meta property="og:locale" content="${esc(meta.locale || 'en_US')}">
<style>html.cg-wait body{visibility:hidden}</style>
${styles(base)}
</head>`;
}

function header(base) {
  const h = (hash) => home(base, hash);
  return `<header class="top">
  <a class="brand" href="${h('#top')}" id="top">
    <span class="mg">${esc(basics.name)}</span><span class="m dot">.</span>
    <span class="p">Patch notes · last patched ${esc(monthYear)}</span>
  </a>
  <nav class="nav" aria-label="Main">
    <a href="${h('#work')}"><span class="mg">Work</span><span class="p">Career log</span></a>
    ${projects.length ? `<a href="${h('#made')}"><span class="m">Projects</span><span class="g">Glossary</span><span class="p">Builds</span></a>` : ''}
    <a href="${base}Resume.pdf" class="navres">Resume (PDF)</a>
    <a href="${h('#hi')}"><span class="m">Say hi</span><span class="g">Correspond</span><span class="p">Contact</span></a>
  </nav>
</header>`;
}

function footer(base) {
  return `<footer class="foot">
  <div class="m friend"><img src="${base}images/pachi.svg" alt="" width="30" height="34"><span class="hand">a friend,<br>not a self-portrait</span></div>
  <p class="g sc">Colophon</p>
  <p class="fine"><span class="g">Set in Cormorant Garamond and EB Garamond. </span><span class="p">Printed in two inks. </span>© ${BUILT.getFullYear()} · Hand-built, no frameworks. The resume PDF rebuilds whenever I publish.</p>
  <div class="editions" role="group" aria-label="Editions">
    <span class="elabel">This site comes in three editions, picked at random each visit. You're reading <b id="edname">this one</b>.</span>
    <button type="button" data-ed="margins">Margins</button>
    <button type="button" data-ed="glossary">Glossary</button>
    <button type="button" data-ed="patch-notes">Patch Notes</button>
  </div>
</footer>`;
}

const shell = (opts, body, bodyClass = '') => `${head(opts)}
<body${bodyClass ? ` class="${bodyClass}"` : ''}>
<a class="skip" href="#main">Skip to content</a>
<div class="wrap">
${header(opts.base)}
${body}
${footer(opts.base)}
</div>
</body>
</html>
`;

// ---------- home ----------

function projectCard(p, base) {
  const x = p.x;
  const icon = imageUrl(p.icon, 112);
  const shot = x.cardShot ? `${base}images/shots/${x.cardShot}` : imageUrl(p.image, 360);
  const shotAlt = x.cardShot ? x.cardShotAlt : p.imageAlt;
  const isNew = (x.tags || [])[0] === 'NEW';
  const tag = (x.tags || [])[0];
  const ety = x.etym
    ? `<p class="ety"><i class="g">Etym.</i> ${esc(x.etym)} <span class="more">Read the write-up →</span></p>`
    : x.usage
      ? `<p class="ety g"><i>Usage.</i> ${esc(x.usage)}</p>`
      : x.platform
        ? `<p class="ety gp"><i class="g">Edition.</i> <span class="g">${x.platform.replace(/<br>/g, ', ').replace(/^./, (c) => c.toUpperCase())}.</span><span class="p">Ships on ${lowerFirst(x.platform.replace(/<br>/g, ', '))}.</span></p>`
        : '';
  let fig;
  if (x.terminal) {
    fig = `<figure class="fig">
        <span class="m svc" aria-label="Services running in the homelab"><span class="dim">$ docker ps</span><br>${x.terminal.map((s) => `<i></i>${esc(s)}`).join('<br>')}</span>
        ${SVG.rack('gp rack')}
        <figcaption class="g">Fig. ${esc(p.name[0])}, not to scale</figcaption>
      </figure>`;
  } else if (shot && icon) {
    fig = `<figure class="fig"><img class="m shot" src="${esc(shot)}" alt="${esc(shotAlt || '')}" loading="lazy"><img class="gp icon" src="${esc(icon)}" alt="${esc(p.name)} app icon" loading="lazy"><figcaption class="g">Fig. ${esc(p.name[0])}, the icon</figcaption></figure>`;
  } else if (icon || shot) {
    fig = `<figure class="fig"><img class="icon solo" src="${esc(icon || shot)}" alt="${esc(icon ? `${p.name} app icon` : shotAlt || '')}" loading="lazy"><figcaption class="g">Fig. ${esc(p.name[0])}, the icon</figcaption></figure>`;
  } else {
    fig = '';
  }
  const featured = p === projects[0];
  const classes = ['proj', featured && 'featured', p === alpha[alpha.length - 1] && 'alpha-last'].filter(Boolean).join(' ');
  return `<a class="${classes}" style="--alpha:${alpha.indexOf(p) + 1}" href="${projectHref(base, p)}">
      <span class="g letter">${esc(p.name[0])}</span>
      ${tag ? `<span class="p"><span class="tag${isNew ? ' new' : ''}">${esc(tag)}</span></span>` : ''}
      <div class="m meta">${x.platform || ''}${icon ? `<img class="appicon" src="${esc(icon)}" alt="" loading="lazy">` : ''}</div>
      <div class="pbody">
        <div class="nameline"><h3 class="pname">${esc(p.name)}</h3>${x.pron ? `<span class="g pr">${esc(x.pron)}</span>` : ''}${x.edition ? `<span class="g ed">${esc(x.edition)}</span>` : ''}${featured ? '<span class="m hand newest">← newest!</span>' : ''}</div>
        <p class="desc"><i class="g pos">n.</i> ${esc(p.description)}</p>
        ${ety}
      </div>
      ${fig}
    </a>`;
}

function homePage() {
  const base = '';
  const summary = (basics.summary || '').split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean);
  const [lede = '', ...rest] = summary;
  const fill = (s) => s.replace('{since}', since);
  const showProjects = projects.length > 0;
  const schools = onSite(resume.education?.hidden) ? (resume.education?.schools || []).filter((s) => onSite(s.hidden)) : [];
  const volunteer = onSite(resume.volunteer?.hidden) ? (resume.volunteer?.volunteer || []).filter((v) => onSite(v.hidden)) : [];
  const skills = onSite(resume.skills?.hidden) ? resume.skills?.skills || [] : [];
  const profiles = (basics.profiles || []).filter((p) => /^https:\/\//.test(p.url || ''));
  const issues = extras.home.knownIssues || [];
  const chapters = [
    ['#work', "Where I've worked"],
    showProjects && ['#made', "A glossary of things I've made"],
    (schools.length || volunteer.length || skills.length) && ['#also', 'Schooling, service and tools'],
    ['#hi', 'Correspondence'],
  ].filter(Boolean);

  const body = `<section class="hero" aria-label="Introduction">
  <div class="aside m">
    <p class="note">${fill(extras.home.marginNote)}</p>
    <p class="hand konami-hint">psst. try<br>↑ ↑ ↓ ↓ ← → ← → B A<br>on your keyboard</p>
  </div>

  <div class="title">
    <p class="g kicker">The collected works of</p>
    ${SVG.asterisk}
    <h1><span class="first">${esc(basics.name.split(' ')[0])}</span> <span class="last">${esc(basics.name.split(' ').slice(1).join(' '))}</span></h1>
    ${SVG.squiggle}
    ${SVG.orn}
    <p class="g tagline">${fill(extras.home.glossaryTagline)}</p>
    <p class="g folio">i</p>
  </div>

  <div class="p badge" aria-hidden="true">
    <div><span class="cap">Version</span><b>${years}.0</b><span class="cap">years in tech</span></div>
  </div>

  <nav class="g toc" aria-label="Contents">
    <p class="sc">Contents</p>
    <a href="#preface"><span class="num"></span><span class="t">Preface</span><span class="lead"></span><i>ii</i></a>
    <a href="#resume"><span class="num"></span><span class="t">The long version</span><span class="lead"></span><i>iii</i></a>
    ${chapters.map(([href, t], i) => `<a href="${href}"><span class="num">${ROMAN[i]}.</span><span class="t">${esc(t)}</span><span class="lead"></span><span>${i + 1}</span></a>`).join('\n    ')}
    <a href="#errata"><span class="num"></span><span class="t"><i>Errata</i></span><span class="lead"></span><i>?</i></a>
    <p class="folio">ii</p>
  </nav>

  <div class="intro" id="preface">
    <p class="g sc">Preface</p>
    <p class="p cap">Current build</p>
    <p class="lede"><span class="g drop">${esc(lede[0] || '')}</span><span class="mp">${esc(lede[0] || '')}</span>${esc(lede.slice(1))}</p>
    ${rest.map((para) => `<p class="more-about">${esc(para)}</p>`).join('\n    ')}
  </div>

  <div class="resume-wrap">
    <p class="g sc">The long version</p>
    <a id="resume" class="resume" href="Resume.pdf">
      ${SVG.doc}
      <span class="m rtext"><b>The long version</b><span>My full resume as a PDF, rebuilt every time I publish.</span></span>
      <span class="m rgo">Download ↓</span>
      <span class="g plate">
        <span class="sc exl">Ex libris</span>
        ${SVG.plateOrn}
        <span class="pname">${esc(basics.name)}</span>
        <span class="psub">The full resume, bound as a PDF</span>
        <span class="sc pbtn">Download the PDF ↓</span>
      </span>
      <span class="p cap">Admit one</span>
      <span class="p tix">Resume (PDF) ↓</span>
    </a>
    <p class="p tixnote">The full changelog, as one PDF. It rebuilds every time I publish.</p>
  </div>

  ${issues.length ? `<div class="p issues">
    <p class="cap">Known issues</p>
    <ul>
      ${issues.map((i) => `<li>${esc(i)}</li>`).join('\n      ')}
    </ul>
  </div>` : ''}
</section>

<main class="body" id="main">

<section id="work" class="work">
  <span id="experience"></span>
  <h2 class="sh"><span class="g n">Chapter I.</span><span class="m">Work</span><span class="g">Where I've worked</span><span class="p">Career log</span></h2>
  <div class="jobs">
    ${jobs.map((job) => `<div class="job"><span class="when">${esc(span(job.startDate, job.endDate))}</span><div><p class="co"><strong>${esc(job.company)}</strong>, ${esc(lowerFirst(job.position))}</p>${job.summary ? `<p class="what">${esc(job.summary)}</p>` : ''}</div></div>`).join('\n    ')}
  </div>
</section>

${showProjects ? `<section id="made" class="made">
  <span id="projects"></span>
  <div class="mhead">
    <h2 class="sh"><span class="g n">Chapter II.</span><span class="m">Things I've made</span><span class="g">A glossary of things I've made</span><span class="p">Builds</span></h2>
    <p class="g sub">Arranged alphabetically, as glossaries insist.</p>
    <span class="p cap">${projects.length} ${projects.length === 1 ? 'entry' : 'entries'}</span>
  </div>
  <div class="list">
    ${projects.map((p) => projectCard(p, base)).join('\n\n    ')}
  </div>
</section>` : ''}

${schools.length || volunteer.length || skills.length ? `<section id="also" class="work also">
  <h2 class="sh"><span class="g n">Chapter ${ROMAN[chapters.findIndex(([h]) => h === '#also')]}.</span><span class="m">Also</span><span class="g">Schooling, service and tools</span><span class="p">Other stats</span></h2>
  <div class="jobs">
    ${schools.map((s) => `<div class="job"><span class="when">${esc(s.startDate ? span(s.startDate, s.endDate) : yearOf(s.endDate) || '')}</span><div><p class="co"><strong>${esc(s.institution)}</strong>, ${esc(lowerFirst([s.studyType, s.area].filter(Boolean).join(' in ')))}</p></div></div>`).join('\n    ')}
    ${volunteer.map((v) => `<div class="job"><span class="when">Service</span><div><p class="co"><strong>${esc(v.organization)}</strong>, ${esc(lowerFirst(v.position))}</p>${v.summary ? `<p class="what">${esc(v.summary)}</p>` : ''}</div></div>`).join('\n    ')}
    ${skills.map((s) => `<div class="job"><span class="when">${esc(s.name)}</span><div><ul class="stack">${(s.keywords || []).map((k) => `<li>${esc(k)}</li>`).join('')}</ul></div></div>`).join('\n    ')}
  </div>
</section>` : ''}

<section id="hi" class="hi">
  <span id="contact"></span>
  <h2 class="sh"><span class="g n">${ROMAN[chapters.length - 1]}.</span><span class="m">Say hi</span><span class="g">Correspondence</span><span class="p">Contact</span></h2>
  <div>
    <p class="g letterline">Letters about roles, projects or a good book are all welcome.</p>
    <a class="email" href="mailto:${esc(basics.email)}">${esc(basics.email)}</a>
    <p class="links">${profiles.map((p) => `<a href="${esc(p.url)}" rel="me noopener">${esc(p.network)}</a>`).join('')}<a class="m" href="Resume.pdf">Resume (PDF)</a></p>
    <aside id="errata" class="g errata">
      <p class="sc">Errata</p>
      <p>This book comes in three bindings. The buttons at the foot of the page change it.</p>
    </aside>
  </div>
</section>

</main>`;

  const meta = resume.metadata || {};
  return shell({ base, title: meta.title || basics.name, description: meta.description || firstSentence(lede), path: '' }, body);
}

// ---------- project pages ----------

function projectPage(p, i) {
  const base = '../../';
  const x = p.x;
  const next = projects[(i + 1) % projects.length];
  const [first, ...restName] = p.name.split(' ');
  const last = restName.join(' ');
  const desc = p.description || '';
  const tags = (x.tags || []).map((t) => `<span class="tag${t === 'NEW' ? ' new' : ''}">${esc(t)}</span>`).join('');
  const links = projectLinks(p);
  const btns = links.map((l) => `<a class="btn" href="${esc(l.url)}" rel="noopener">${esc(l.label)} ↗</a>`).join('');

  let shots = '';
  if (x.shots?.length) {
    const figs = x.shots
      .map(([file, alt, cap], n) => `<figure class="shot"><img src="${base}images/shots/${esc(file)}" alt="${esc(alt)}" loading="lazy"><figcaption><span class="g sc">Plate ${ROMAN[n]}</span><span class="gp">${esc(cap)}</span></figcaption></figure>`)
      .join('');
    shots = `<section class="shots${x.shots.length === 1 ? ' one' : ''}" aria-label="Screens">${x.handnote ? `<p class="m hand shotnote">${x.handnote}</p>` : ''}<div class="strip">${figs}</div></section>`;
  } else if (x.terminal) {
    shots = `<section class="shots rackwrap" aria-label="Services"><div class="m svc big"><span class="dim">$ docker ps</span><br>${x.terminal.map((s) => `<i></i>${esc(s)}`).join('<br>')}</div><figure class="gp fig">${SVG.rack('rack')}<figcaption class="g">Fig. ${esc(p.name[0])}, not to scale</figcaption></figure></section>`;
  } else {
    const img = imageUrl(p.image, 600, base) || imageUrl(p.icon, 600, base);
    if (img) {
      shots = `<section class="shots one" aria-label="Screens"><div class="strip"><figure class="shot"><img src="${esc(img)}" alt="${esc(p.imageAlt || `${p.name} icon`)}" loading="lazy"><figcaption><span class="g sc">Plate I</span><span class="gp">${esc(p.imageAlt || '')}</span></figcaption></figure></div></section>`;
    }
  }

  const sl = (m, g, pn) => `<h2 class="sl"><span class="m">${m}</span><span class="g">${g}</span><span class="p">${pn}</span></h2>`;
  const secs = [];
  if (p.highlights?.length) secs.push(`<section class="sec">${sl('What it does', 'Definitions', 'Features')}<ol class="feats">${p.highlights.map((h) => `<li>${esc(h)}</li>`).join('')}</ol></section>`);
  if (x.credit) secs.push(`<section class="sec"><div>${sl('Credit where due', 'Etymology', 'Credits')}${x.creditNote ? `<p class="m hand">${x.creditNote}</p>` : ''}</div><p class="prose">${esc(x.credit)}</p></section>`);
  if (x.why) secs.push(`<section class="sec">${sl('Why I built it', "Author's note", 'Dev commentary')}<p class="prose">${esc(x.why)}</p></section>`);
  if (x.stack?.length) secs.push(`<section class="sec">${sl('Built with', 'Bound with', 'Under the hood')}<ul class="stack">${x.stack.map((s) => `<li>${esc(s)}</li>`).join('')}</ul></section>`);
  if (next !== p) secs.push(`<section class="sec g"><h2 class="sl">See also</h2><p class="prose"><a href="${projectHref(base, next)}">${esc(next.name)}</a>${next.x.seeAlso ? `, ${esc(next.x.seeAlso)}` : ''}.</p></section>`);

  const body = `<main class="case" id="main">
  <div class="crumbs">
    <a class="back" href="${home(base, '#made')}">← <span class="m">All projects</span><span class="g">Back to the glossary</span><span class="p">All builds</span></a>
    <span class="g sc">Chapter II · ${esc(p.name[0])}</span>
  </div>
  <section class="chero">
    <div class="m cmeta">${x.pageMeta ? `<p class="note">${x.pageMeta}</p>` : ''}${SVG[x.doodle] || ''}</div>
    <div class="chead">
      ${x.edition ? `<p class="g sc edmark">${esc(x.edition)}</p>` : ''}${tags ? `<p class="p tags">${tags}</p>` : ''}
      <h1><span class="first">${esc(first)}</span>${last ? ` <span class="last">${esc(last)}</span>` : ''}</h1>
      ${SVG.smallSquiggle}
      ${x.pron ? `<p class="g pron">${esc(x.pron)} <i>n.</i></p>` : ''}
      ${SVG.orn}
      <p class="lede"><span class="g drop">${esc(desc[0] || '')}</span><span class="mp">${esc(desc[0] || '')}</span>${esc(desc.slice(1))}</p>
      ${btns ? `<div class="btns">${btns}</div>` : ''}
    </div>
  </section>
  ${shots}
  ${secs.join('\n  ')}
  ${next !== p ? `<a class="next" href="${projectHref(base, next)}"><span class="m hand">next up ↘</span><span class="nlabel"><span class="m">Next project</span><span class="g">Turn the page</span><span class="p">Next build</span></span><span class="nname">${esc(next.name)} →</span></a>` : ''}
</main>`;

  return shell(
    { base, title: `${p.name}, ${basics.name}`, description: firstSentence(desc), path: `projects/${p.slug}/` },
    body,
    'project'
  );
}

function notFoundPage() {
  // Netlify serves 404.html for any path, so it uses root-relative links.
  const body = `<main class="case" id="main">
  <section class="chero"><div class="chead">
    <h1><span class="first">Not</span> <span class="last">found</span></h1>
    <p class="lede">That page isn't here. It may have moved when the site was rebuilt.</p>
    <div class="btns"><a class="btn" href="/">Back to the start</a></div>
  </div></section>
</main>`;
  return shell({ base: '/', title: `Not found, ${basics.name}`, description: 'Page not found.', path: '404' }, body, 'project');
}

// ---------- write ----------

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
cpSync(join(here, 'public'), OUT, { recursive: true });
cpSync(join(here, 'src', 'edition.js'), join(OUT, 'edition.js'));

writeFileSync(join(OUT, 'index.html'), homePage());
projects.forEach((p, i) => {
  const dir = join(OUT, 'projects', p.slug);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'index.html'), projectPage(p, i));
});
writeFileSync(join(OUT, '404.html'), notFoundPage());

console.log(`Built ${1 + projects.length} pages into ${OUT}`);
