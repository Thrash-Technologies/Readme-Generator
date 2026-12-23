<div align="left">

# README Generator

**Turn a single JSON file into a clean, badge-styled README.md.**

![Python](https://img.shields.io/badge/Python-fed001?style=for-the-badge&logo=python&logoColor=2d2d2d)
![Jinja2](https://img.shields.io/badge/Jinja2-2d2d2d?style=for-the-badge&logo=jinja&logoColor=fed001)
![Nunjucks](https://img.shields.io/badge/Nunjucks-fed001?style=for-the-badge&logo=nunjucks&logoColor=2d2d2d)
![JavaScript](https://img.shields.io/badge/JavaScript-2d2d2d?style=for-the-badge&logo=javascript&logoColor=fed001)
![License](https://img.shields.io/badge/License-GPLv3-fed001?style=for-the-badge&logo=gnu&logoColor=2d2d2d)

</div>

## Preview

<p align="center">
<img src="docs/web-editor.png" width="48%" alt="Live editor — form, preview, raw view">
<img src="docs/web-markdown.png" width="48%" alt="Raw Markdown tab">
</p>

> Left: live preview pane. Right: raw Markdown output.

## Features

- **Data separated from design**: README content lives in JSON, presentation lives in the template.
- **Badge builder**: shields.io badges with accent/dark variants, logos and links, colored from one theme.
- **Ten section types**: header, paragraph, note, bullets, code, table, gallery, images, badges, grouped badges.
- **One template, two engines**: the CLI (Jinja2) and the web app (nunjucks) render the same file.
- **Web editor**: form, live preview, raw Markdown view, JSON paste and copy, LLM prompt included. No server, no upload.

## Installation

```bash
git clone https://github.com/Thrash-Technologies/Readme-Generator
cd Readme-Generator

python -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate
pip install -r requirements.txt
```

## Usage

```bash
# 1. Copy the sample data, then fill it in with your own
cp data/example.json data/my-project.json

# 2. Generate
python generate.py data/my-project.json              # -> output/my-project.md
python generate.py data/my-project.json -o README.md # specify output path
python generate.py data/my-project.json --stdout     # print to the terminal
```

> Generate the JSON with your own LLM: copy [PROMPT.md](PROMPT.md) into the model, then load its answer with `Paste JSON` or save it for the CLI.

## Web version (GitHub Pages)

`index.html` + `app.js` render the same template **entirely in your browser** (via [nunjucks](https://mozilla.github.io/nunjucks/)).

- **Live preview**: edits apply as you type
- **Undo and redo**: `Ctrl+Z` and `Ctrl+Shift+Z` (or the buttons) cover typing, removed sections, loaded files and Reset, until you close the page
- **Quick download**: `Ctrl+Enter` saves the README.md
- **JSON in and out**: load a file, paste raw JSON, copy or save it back
- **LLM prompt**: `Copy LLM prompt` puts the full schema on your clipboard
- **Theme editor**: accent color, dark color and badge style
- **Your data stays local**: autosaved to `localStorage`; load and save JSON files as you like

### Deploy to GitHub Pages

1. Push the repo to GitHub.
2. **Settings → Pages → Build and deployment → Source: Deploy from a branch**.
3. Branch `main`, folder `/ (root)` → **Save**.

### Run locally

```bash
python -m http.server 8000     # then open http://localhost:8000
```

> Needs a local server (not `file://`) because the template and example data are fetched at runtime.

## Data structure

The order of sections in the README follows the order of the `sections` array. Every section may also have `title` (rendered as `##`) and `rule` (adds `---` after it).

| Type | Content | Fields |
|---|---|---|
| `header` | Title block | `title`, `tagline?`, `align?`, `badges?` |
| `paragraph` | Plain text | `text` |
| `note` | Blockquote | `text` |
| `bullets` | List of points | `points` → `["...", "..."]` |
| `code` | Fenced code block | `lang`, `code`, `text?` |
| `table` | Table | `headers`, `rows` |
| `gallery` | HTML card grid | `columns?`, `width?`, `entries` → `[{title, role?, description?, image, url?, badges?}]` |
| `images` | Image row | `images` → `[{src, alt?, width?}]`, `align?` |
| `badges` | Badges or link buttons | `badges` → `[{label, url?, variant?, logo?}]` |
| `groups` | Badges under sub-headings | `groups` → `[{name, badges}]` |

A badge `variant` is `accent` (gold background, dark logo) or `dark` (dark background, gold logo). `bg`, `logo_color` and `style` override it per badge.

## Theme

```json
"theme": {
  "accent": "#fed001",
  "dark": "#2d2d2d",
  "badge_style": "for-the-badge"
}
```

All keys are optional. To change the layout, edit `templates/readme.md.j2`.

## Project structure

```
README-Generator/
├── index.html               # web app UI (GitHub Pages entry point)
├── history.js               # undo history
├── app.js                   # client-side renderer (nunjucks + form + preview)
├── generate.py              # JSON -> Markdown (CLI)
├── templates/readme.md.j2   # presentation template (shared by CLI & web)
├── data/
│   └── example.json         # sample data (fictional)
├── requirements.txt
├── LICENSE                  # GPL-3.0
├── .nojekyll                # disable Jekyll processing on GitHub Pages
└── .gitignore
```

## License

Released under the [GNU General Public License v3.0 or later](LICENSE).
Copyright (C) 2026 Muhammad Zaini.

You are free to use, modify, and share this project, provided that:

- **Attribution is retained**: the copyright notice and license must remain in the source files, and changes must be marked.
- **It stays open source**: modified versions you distribute must also be GPL-licensed and have their source code available.

The README you produce with this tool is entirely yours and is not covered by this license.

## Privacy

`.gitignore` excludes `data/*.json` (except `example.json`) and `output/`, so personal data and generated files are never committed.

The web version never sends your data anywhere: your JSON is stored only in your browser's `localStorage`. The page loads its libraries from jsDelivr, and the preview loads badge images from img.shields.io (the badge text is part of those URLs).

## Connect

[![Portfolio](https://img.shields.io/badge/Portfolio-fed001?style=for-the-badge&logo=google-chrome&logoColor=2d2d2d)](https://zaini-portofolio.vercel.app/)
[![Itch.io](https://img.shields.io/badge/ITCH.IO-2d2d2d?style=for-the-badge&logo=itch.io&logoColor=fed001)](https://lordzaini.itch.io/)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-fed001?style=for-the-badge&logoColor=2d2d2d)](https://www.linkedin.com/in/muhammad-zaini-a8582b306)
[![YouTube](https://img.shields.io/badge/YouTube-2d2d2d?style=for-the-badge&logo=youtube&logoColor=fed001)](https://www.youtube.com/@ZenSlafuraga)
[![Instagram](https://img.shields.io/badge/Instagram-fed001?style=for-the-badge&logo=instagram&logoColor=2d2d2d)](https://www.instagram.com/muhammad_zaini2404/)
[![Email](https://img.shields.io/badge/Email-2d2d2d?style=for-the-badge&logo=gmail&logoColor=fed001)](mailto:muhammadzaini1118@gmail.com)
