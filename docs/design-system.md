# rendertable — design system

The chosen visual language: **Cobalt** (modern-minimal). White paper, one cobalt-blue accent, engineered restraint. All values are OKLCH and locked; use these tokens, do not introduce new colors. Canonical machine-readable copy: [`tokens.css`](./tokens.css).

## Principle

Minimalist, not heavy. A small library earns a light identity: white ground, a single accent, thin rules, real components used sparingly (format chips, a demo panel, a comparison table). No gradients, no textures, no shadows beyond a 1px lift.

## Color — light surface

| Token | OKLCH | Role |
| --- | --- | --- |
| `--color-paper` | `98.5% 0.004 250` | page background |
| `--color-paper-2` | `96.5% 0.006 250` | raised panels, table header |
| `--color-rule` | `89% 0.008 252` | hairline borders |
| `--color-rule-strong` | `83% 0.01 252` | emphasized borders |
| `--color-ink` | `24% 0.02 258` | primary text, headings |
| `--color-ink-2` | `34% 0.018 257` | secondary text |
| `--color-muted` | `50% 0.015 255` | captions, labels |

## Color — accent (cobalt)

| Token | OKLCH | Role |
| --- | --- | --- |
| `--color-accent` | `58% 0.2 256` | links, primary buttons, sort indicator, focus |
| `--color-accent-dim` | `50% 0.19 256` | accent hover |
| `--color-accent-lite` | `72% 0.14 256` | accent on dark surfaces |
| `--color-accent-ink` | `98.5% 0.004 250` | text on accent fill |
| `--color-accent-wash` | `58% 0.2 256 / 0.1` | selection, soft badges |

## Color — graphite (dark surface, for inverted sections / code)

| Token | OKLCH | Role |
| --- | --- | --- |
| `--color-graphite` | `22% 0.016 260` | dark section background |
| `--color-graphite-2` | `26% 0.016 260` | raised on dark |
| `--color-graphite-rule` | `33% 0.016 260` | borders on dark |
| `--color-graphite-fg` | `93% 0.006 252` | text on dark |
| `--color-graphite-muted` | `66% 0.015 254` | muted text on dark |

## Color — semantic

| Token | OKLCH | Role |
| --- | --- | --- |
| `--color-success` | `64% 0.13 160` | pass, positive delta |
| `--color-warning` | `72% 0.15 70` | caution |
| `--color-error` | `58% 0.2 25` | parse error, negative delta |

## Type

| Role | Family | Use |
| --- | --- | --- |
| Display | **Space Grotesk** (400–700) | headings, brand, buttons |
| Body | **Inter** (400–600) | prose, UI |
| Mono | **JetBrains Mono** (400–600) | code, labels, data, install command |

Scale is a 1.2 (minor-third) ratio, `--step--1` … `--step-6`. Headings carry `letter-spacing: -0.02em`.

## Space & shape

4 px base scale (`--space-*`). Radii: `--radius-sm` 6px (inputs, cells), `--radius` 10px (panels), `--radius-lg` 16px (demo card). Motion: `--dur` 0.15s on `--ease-out`; respect `prefers-reduced-motion`.

## rendertable table binding

The library reads `--at-*` variables from any ancestor. Add class `rendertable-host` (defined in `tokens.css`) to the demo container so the table adopts Cobalt natively — accent, header, borders, and radius all map to the tokens above.

```html
<link rel="stylesheet" href="./tokens.css">
<div id="app" class="rendertable-host"></div>
```
