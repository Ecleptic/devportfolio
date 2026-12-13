# Cameron Green's Portfolio

Personal portfolio website with CMS-powered resume editing.

**Live Site:** [camerongreens.com](https://camerongreens.com)  
**Resume Editor:** [camkgreen.sanity.studio](https://camkgreen.sanity.studio)

## 🚀 Quick Start

### Local Development
```bash
# Build the site (plain HTML, no framework)
cd pdf && npm install && cd ..
cd site
npm run build                  # writes site/out/, including Resume.pdf
npm test                       # builds into a temp folder and checks it
npx serve out                  # or any static file server

# Start Sanity Studio (optional)
cd sanity-studio
npm install
npm run dev                    # http://localhost:3333
```

### Edit Your Resume
**Option 1: Mobile/Web CMS + GitHub Action (Automated)**
1. Visit: https://camkgreen.sanity.studio/
2. Log in with GitHub/Google
3. Edit your content and click "Publish"
4. Go to [GitHub Actions](https://github.com/Ecleptic/devportfolio/actions/workflows/sync-from-sanity.yml)
5. Click "Run workflow" → "Run workflow"
6. GitHub Action syncs and commits automatically!

**Option 2: Mobile/Web CMS + Manual Sync**
1. Visit: https://camkgreen.sanity.studio/
2. Log in with GitHub/Google
3. Edit your content and click "Publish"
4. On your computer: `cd scripts && npm run sync-from-sanity`
5. Commit: `git add resume.json && git commit -m "Update resume" && git push`

**Option 3: Direct JSON Editing**
1. Edit `resume.json` directly
2. Optionally sync to Sanity: `cd scripts && npm run sync-to-sanity`

**Content ownership:** Sanity owns resume text, experience, projects, and skills. The site and PDF read the exported `resume.json` at build time. Keep content changes in Sanity and code changes in Git.

**Project images:** In Sanity, `image` and optional `icon` accept either a filename in `site/public/images` or an HTTPS `cdn.sanity.io/images/` URL. Keep these fields as strings so the JSON export preserves them. Add `imageAlt` to describe each cover; icons next to project names are decorative. The site requests smaller CDN variants, while the original asset URL stays in Sanity. Unknown local files or unsupported URLs fall back to a text-only card.

**Keep CMS content in sync:** A later Sanity export replaces `resume.json`. After reviewing and approving direct JSON changes, sync that content back to Sanity before the next CMS publish. Do not run either sync against unreviewed changes.

## 📂 Project Structure

```
devportfolio/
├── resume.json                    # Build input exported from Sanity
├── site/                          # The portfolio site (plain HTML, no framework)
│   ├── build.mjs                  # Writes out/ from resume.json
│   ├── content/extras.json        # Screenshots and per-edition flourishes
│   ├── src/pick.js                # Inline in each page: picks one of three looks before first paint
│   ├── src/edition.js             # Footer edition switcher and the Konami easter egg
│   ├── src/themes/                # margins.css, glossary.css, patch-notes.css (inlined at build)
│   ├── public/fonts/              # Self-hosted fonts (OFL), listed in content/fonts.json
│   └── public/                    # Images copied as-is
├── sanity-studio/                 # Content Management System
│   ├── schemas/resume.ts          # Resume data structure
│   └── sanity.config.ts           # Studio configuration
├── scripts/                       # Sync utilities
│   ├── sync-json-to-sanity.js     # Import JSON → Sanity
│   └── sync-sanity-to-json.js     # Export Sanity → JSON
└── pdf/                           # PDF generator
    └── generate-resume.js         # Creates Resume.pdf
```

## 🎨 Features

### Portfolio Website
- **Plain HTML and CSS**, written by one dependency-free Node script
- **Three editions** (Margins, Glossary, Patch Notes): one shared page structure and three stylesheets. A new visit or a reload picks one at random, never the one you just saw; clicking around keeps it. `#margins`, `#glossary` or `#patch-notes` in the address forces one, the footer buttons switch, and the Konami code flips to the next.
- **A page per project** at `/projects/<name>/`
- **Automated PDF generation** on every build
- **Data-driven** from `resume.json`; `site/content/extras.json` adds what Sanity has no field for (screenshots, tool lists, flourishes)
- **Deployed on Netlify** with auto-deployments

### Content Management (Sanity)
- **Mobile-optimized** editing interface
- **OAuth authentication** (GitHub/Google)
- **Bidirectional sync** with resume.json
- **Version control** via Git
- **Accessible anywhere** via https://camkgreen.sanity.studio/

### Resume PDF Generator
- **Automated** PDF creation from resume.json
- **Professional** single-page layout
- **Customizable** styling
- **CLI support** for manual generation

## 🔄 Workflows

### Update Resume (via CMS + GitHub Action)
1. Edit in Sanity Studio: https://camkgreen.sanity.studio/
2. Trigger GitHub Action: https://github.com/Ecleptic/devportfolio/actions
3. Action syncs and commits automatically
4. Netlify deploys automatically

### Update Resume (via CMS + Manual Sync)
1. Edit in Sanity Studio
2. `cd scripts && npm run sync-from-sanity`
3. `git add resume.json && git commit -m "Update resume"`
4. `git push` (triggers Netlify deployment)

### Update Resume (via JSON)
1. Edit `resume.json` directly
2. (Optional) `cd scripts && npm run sync-to-sanity`
3. `git add resume.json && git commit -m "Update resume"`
4. `git push` (triggers Netlify deployment)

### Generate PDF Manually
```bash
cd pdf
node generate-resume.js --output /path/to/output.pdf
```

## 🛠️ Tech Stack

- **Frontend:** HTML, CSS, a little JavaScript, built by `site/build.mjs`
- **CMS:** Sanity Studio with custom schema
- **PDF:** PDFKit with custom layout
- **Deployment:** Netlify (static export)
- **Version Control:** Git with automated sync

## 📚 Documentation

For detailed information about the Sanity CMS integration, see:
- **[COMPLETION_SUMMARY.md](./COMPLETION_SUMMARY.md)** - Complete guide to the CMS system

## 🔐 Environment Variables

Required for full functionality:

The site build needs no environment variables.

**`sanity-studio/.env.local`:**
```env
SANITY_STUDIO_PROJECT_ID=qet8gm0s
SANITY_STUDIO_DATASET=production
SANITY_API_TOKEN=<your-token>
GITHUB_TOKEN=<your-token>
SANITY_WEBHOOK_SECRET=<your-secret>
```

## 📱 Mobile Editing

Add Sanity Studio to your phone:
1. Visit https://camkgreen.sanity.studio/ on your phone
2. Log in with GitHub or Google
3. Tap "Add to Home Screen" (iOS) or "Add to Home screen" (Android)
4. Edit resume anywhere!

## 🚢 Deployment

**Automatic:** Push to GitHub → Netlify builds and deploys  
**Manual:** `cd site && npm run build` → Upload `site/out/`

Netlify's base directory is `site` and its publish directory is `site/out`, written from the repo root because this Netlify project resolves publish paths that way (see `site/netlify.toml`).

## 📄 License

MIT License - See LICENSE.md

## 👤 Author

**Cameron Green**
- Website: https://camerongreens.com
- GitHub: [@Ecleptic](https://github.com/Ecleptic)
- LinkedIn: [cameron-k-green](https://www.linkedin.com/in/cameron-k-green/)
