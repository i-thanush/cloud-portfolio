# DESIGN.md — Sai Thanush portfolio

**Direction: "Editorial engineer."** One bold idea, repeated: a bright editorial page with big,
heavy type and a real portrait, broken by deep-teal *chapters* that read like the dark spreads of
a magazine. Motion is purposeful and few: a 3D camera that travels between chapters, a role card
that flips, doors that open, years that roll. Everything else stays still.

References: the portfolios in the owner's Instagram references (greeting hero with a portrait on
the right, flipping role card, dark timeline chapter, doors). Patterns are learned, nothing is
copied. Not based on a design-system library comparison.

## Colour

| Token | Light (page) | Dark chapter | Role |
|---|---|---|---|
| `--bg` | `#ffffff` | `#081e1c` | Page and panel background |
| `--bg-2` | `#f5f8f8` | `#0c2825` | Alternate band, insets |
| `--ink` | `#18181b` | `#eefaf8` | Headings and body text |
| `--ink-2` | `#3f3f46` | `#cfe7e3` | Long-form text, list items |
| `--muted` | `#5f6268` | `#9dbab5` | Labels, captions, meta (≥ 4.5:1 on its ground) |
| `--line` / `--line-2` | ink at 9% / 18% | white at 10% / 20% | Borders, dividers |
| `--red` (primary) | `#0f766e` | `#0f766e` | Buttons, active tab, links' underline, focus ring |
| `--red-2` (primary text) | `#115e59` | `#5eead4` | Link and label text on its ground |
| `--ember` (support) | `#2dd4bf` | `#2dd4bf` | Glows, gradient ends, the 3D network |
| `--coral` (single accent) | `#d9481f` | — | One emphasised phrase per page, nothing else |

Rules: teal does all the work; coral appears once (the hero statement). No gradients on text
except the results numbers. Status colours are not needed (no forms).

## Typography

One family: the system sans stack (`Inter` where installed, then SF / Segoe UI / Roboto), so the
site needs no font files and looks native everywhere. Hierarchy comes from size and weight, not
from mixing families.

| Step | Size | Line height | Weight | Use |
|---|---|---|---|---|
| hero | clamp(56px, 8vw, 104px) | 0.95 | 800 | Name only |
| h2 | clamp(34px, 4.4vw, 52px) | 1.05 | 800 | Chapter titles |
| lead | clamp(20px, 2.2vw, 28px) | 1.25 | 600 | Hero statement, greeting |
| h3 | 20px | 1.2 | 700 | Card and role titles |
| body | 17px | 1.6 | 400 | Paragraphs (max 68ch) |
| small | 15px | 1.5 | 400–600 | Lists, buttons, nav |
| label | 13px | 1.4 | 600 | Tags, meta, stat captions |

Letter-spacing tightens with size (−0.045em on the name, −0.02em on h2).

## Spacing

4-based: `8 12 16 24 32` for components (`--s1`…`--s5`), `64–128` fluid between sections. Sections use `--s6` (64–128px fluid) top and bottom;
content width 1180px; page gutter `max(5vw, 18px)`.

## Shape and depth

Radius: 10px (controls), 16px (cards), 24px (chapter panels), pill (buttons, tags).
Shadows: `--shadow-1` for resting cards, `--shadow-2` for the active chapter and lifted cards.
No glassmorphism on content; blur only on the sticky nav.

## Components

- **Button**: primary (teal fill, white text), secondary (outline). Hover lifts 2px; focus shows
  a 3px teal ring; 48px tall.
- **Badge**: pill with a pulsing dot, one line; shortens on phones.
- **Role card**: white pill-card that flips on its X axis every 2.6s.
- **Door**: arched card with title and one-line summary on its face; opens on hover/focus/tap
  to reveal the detail. Reduced motion: door hidden, detail shown.
- **Tabs**: pill tablist, WAI-ARIA keyboard pattern; active tab teal.
- **Chip**: 13px pill for technologies.
- **Card**: 16px radius, 1px line, `--shadow-1`.
- **Chapter**: a section; in 3D view it becomes a panel in space with `--shadow-2`.

## Motion budget

Kept: 3D chapter journey (desktop, can be switched off), portrait turning toward the cursor,
quiet 3D point network behind the hero, role flip, doors, rolling years, results count-up,
skill playground, reveal on scroll. Removed for focus: ink trail, orbiting tool ring, scrolling
tool ticker, decoding headings, dot-grid texture, flowing contact lines.
All motion stops under `prefers-reduced-motion`.

## Imagery

One real portrait, cut into the shard shape with a teal rim. No stock illustrations, no emoji
icons. Project diagrams are simple inline SVG boxes and dashed links in the palette.
