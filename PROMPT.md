# Prompt: generate data JSON for README Generator

You write JSON for README Generator — a tool that renders `README.md` from a JSON
file using the template `templates/readme.md.j2`. Produce the JSON only.

## Rules

- Output raw JSON and nothing else: no explanations, no markdown fences, no comments.
- Use exactly the keys listed below. Never invent keys.
- `sections` order = order of sections in the rendered README.
- Badge URLs are built by the tool — never write shields.io URLs yourself.
- Unknown fields are silently ignored; missing optional fields are fine.

## Schema

Top level:

```json
{
  "theme": { "accent": "#fed001", "dark": "#2d2d2d", "badge_style": "for-the-badge" },
  "sections": []
}
```

`theme` is optional. `badge_style` is one of `for-the-badge`, `flat`, `flat-square`,
`plastic`, `social`.

Every section except `header` accepts optional `title` (rendered as `## title`) and
`rule` (adds `---` after the section).

### `header`

```json
{ "type": "header", "title": "Project Name", "tagline": "One bold line.", "align": "left", "badges": [] }
```

`align`: `left` | `center` | `right`. `tagline` optional.

### `paragraph`

```json
{ "type": "paragraph", "title": "License", "text": "Plain text. Markdown allowed." }
```

### `note`

```json
{ "type": "note", "text": "Rendered as a > blockquote." }
```

### `bullets`

```json
{ "type": "bullets", "title": "Features", "points": ["**Bold lead:** detail.", "..."] }
```

### `code`

```json
{ "type": "code", "title": "Usage", "text": "Optional intro line.", "lang": "bash", "code": "echo hello" }
```

### `table`

Markdown pipe table. First row is the header.

```json
{ "type": "table", "title": "Options", "headers": ["Flag", "Description"], "rows": [["`--fast`", "Enable fast mode"]] }
```

### `gallery`

HTML card grid — image row, caption row, badge row per chunk of `columns` cells.

```json
{
  "type": "gallery",
  "title": "My Games",
  "columns": "3",
  "width": "33%",
  "entries": [
    {
      "title": "Game Name",
      "role": "Project Lead · Game Designer",
      "description": "One or two sentences.",
      "image": "https://example.com/cover.png",
      "url": "https://example.com/game",
      "badges": [
        { "label": "GITHUB", "url": "https://github.com/user/repo", "variant": "accent", "logo": "github" },
        { "label": "ITCH.IO", "url": "https://user.itch.io/game", "logo": "itch.io" }
      ]
    }
  ]
}
```

`role`, `description`, `url`, `badges` optional. `columns` and `width` optional
(defaults `3` / `33%`).

### `images`

```json
{ "type": "images", "title": "Preview", "align": "center", "images": [{ "src": "docs/shot.png", "alt": "Shot", "width": "48%" }] }
```

### `badges`

```json
{ "type": "badges", "title": "Connect", "badges": [] }
```

### `groups`

Badges under `###` sub-headings.

```json
{ "type": "groups", "title": "Tech Stack", "groups": [{ "name": "Game Dev", "badges": [] }] }
```

## Badge object

Used by `header.badges`, `badges`, `groups[].badges`, `gallery.entries[].badges`.

```json
{ "label": "Python", "url": "https://github.com/x", "variant": "dark", "logo": "python", "bg": "fed001", "logo_color": "1a1a00", "style": "flat-square" }
```

- `label` required; `url` optional (badge becomes a link when present).
- `variant`: `accent` (gold background, dark logo) or `dark` (dark background, gold
  logo). Default `dark`.
- `logo`: shields.io logo slug (e.g. `python`, `github`, `itch.io`, `unity`). Omit
  for no logo.
- `bg`, `logo_color` (hex without `#`), `style` override the theme per badge.
