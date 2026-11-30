# AGENTS.md

README generator: JSON → Jinja2 Markdown (CLI), plus a serverless web version rendering the **same template** in the browser with nunjucks.

## Commands

```bash
source venv/bin/activate            # pip install -r requirements.txt (Jinja2 only)

python generate.py data/example.json              # -> output/example.md
python generate.py data/example.json --stdout     # print instead of writing

python -m http.server 8000           # web version; must use a server, not file:// (fetches template + data)
```

No test suite, linter, or CI exists. Verify changes by running the CLI once and loading the web version; the Markdown from both should match.

## Hard constraints

- **`templates/readme.md.j2` is rendered by two engines**: Jinja2 (CLI) and nunjucks (browser, via CDN). Only syntax valid in *both* works: `for`/`if`/`elif`, macros, `set`, `~`, inline `if`, filters `replace`, `urlencode`. No Jinja extensions or custom filters.
- **Never read data keys named `items`, `keys`, `values`, `get`, `update`, `copy`**: Jinja2 resolves `s.items` to the dict method, nunjucks to the value. That is why bullets use `points`.
- **Template output stays at column 0**: indented lines turn into Markdown code blocks. Surplus blank lines are removed by `tidy()`.
- **`DEFAULT_THEME` and `tidy()` are duplicated** in `generate.py` and `app.js`. Change both together.
- **Adding a section `type` requires touching 5 places**: branch in `templates/readme.md.j2`; in `app.js` — `SECTION_TYPES`, `TYPE_LABEL`, `newSection()`, `sectionCard()`; the table in `README.md`; the schema in `PROMPT.md`.
- **Form fields bind via `data-path`**, not IDs. The delegated `input` listener in `wire()` writes through `setPath()`; `data-kind` (`lines`, `badges`, `images`, `table`, `bool`) converts textarea text to data. Structural buttons use `data-act`, handled by the `switch` in `wire()`. The form is re-rendered only after structural actions, never on typing (that would drop focus). Static `index.html` controls are ID-coupled to `$("id")` calls.
- **Badge URLs** are built only in the `badge` macro of the template. Don't rebuild them in JS.
- The web preview sanitizes with DOMPurify; keep it when changing `update()`.

## Data & privacy (gitignore is load-bearing)

- `data/*.json` ignored **except** `data/example.json`. `output/` also ignored.
- `.nojekyll` must stay: GitHub Pages serves the repo root as-is, no build step.
- Web version keeps data only in `localStorage` (key `readme-generator-data`); no upload.
- `PROMPT.md` is fetched by `Copy LLM prompt` (button in the sidebar) and must stay in sync with the template schema.

## Conventions

- Conventional Commits (`feat:`, `docs(readme):`, `chore:`).
- GPL-3.0-or-later: keep the copyright header in `generate.py`, `app.js`, `index.html`, and the template.
