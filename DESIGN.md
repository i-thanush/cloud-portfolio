# DESIGN.md — Sai Thanush portfolio

**Direction: "The studio."** A lamp-lit, charcoal room where each part of the work sits behind a
door. Warm off-white type on charcoal, beige actions, brass details and navy doors. A pull cord in
the corner switches the lights on (an ivory room with charcoal ink). Motion tells the story: the
camera travels between chapters, the role card flips like a spiral-bound page, doors swing open,
the story timeline tilts as you scroll, and the portrait dissolves into a halftone print.

References: the art-directed portfolios in the owner's Instagram references (greeting hero with a
black-and-white portrait, spiral role card, corridor of doors with nameplates, "back in time"
timeline with a large year, projects shown on a screen). Patterns are learned; no copy, names,
images or assets are taken from them.

## Colour

| Token | Lights off (default) | Lights on | Role |
|---|---|---|---|
| `--bg` | `#161616` charcoal | `#f4f1ea` ivory | Page |
| `--bg-2` | `#1e1e1d` | `#ece8de` | Corridor, insets |
| dark chapter `--bg` | `#0e0e0e` | `#0e0e0e` | Results, experience, projects |
| `--ink` | `#ece8e0` | `#161616` | Headings and body |
| `--ink-2` | `#d4cfc5` | `#33302b` | Long-form text, list items |
| `--muted` | `#a39e94` | `#5f5a51` | Labels, dates, captions (≥ 4.5:1) |
| `--red` (primary) | `#e6d9bf` beige | `#1c1c1c` | Buttons, check marks, focus |
| `--brass` | `#c9a25a` | `#94702e` | Eyebrow dots, company names, cord, knobs, plates |
| door | `#27427a` navy | same | Doors only |

Rules: beige is for actions; brass is for small details only; navy appears only on the doors.
Token names `--red` and `--coral` are historical; their roles are what count.

## Typography

Two stacks: the system sans (`Inter`, SF, Segoe UI, Roboto) for everything people read, and the
system mono (`SF Mono`, Cascadia, Menlo, Consolas) for small uppercase labels: eyebrows, dates,
counters, the hero strip, nameplates. No font files are downloaded.

| Step | Size | Line height | Weight | Use |
|---|---|---|---|---|
| hero | clamp(40px, 5.2vw, 78px) | 1.0 | 800 | Greeting and "I am a" |
| year | clamp(72px, 11vw, 150px) | 0.9 | 800 | Story year |
| h2 | clamp(34px, 4.4vw, 52px) | 1.05 | 800 | Chapter titles |
| h3 | 20–36px | 1.1 | 700–800 | Rooms, roles, projects |
| body | 17px | 1.6 | 400 | Paragraphs (max 68ch) |
| small | 15px | 1.5 | 400–600 | Lists, buttons, nav |
| label (mono) | 11–13px, +0.14em, uppercase | 1.4 | 500 | Eyebrows, dates, counters |

## Spacing

`8 12 16 24 32` for components (`--s1`…`--s5`), `--s6` (64–120px fluid) between sections; content
width 1180px; gutter `max(5vw, 18px)`.

## Shape and depth

Radius: 10px controls, 20px cards, 26–28px corridor and project frames, full arches on doors, pill
on buttons and tags. Shadows are dark and soft (`--shadow-1` resting, `--shadow-2` lifted).

## Components

- **Button**: primary beige pill with a round arrow; secondary outline. Hover lifts 2px.
- **Pull cord**: brass pull on a line in the nav; toggles the lights (`aria-pressed`), remembered.
- **Time pill**: Austin time and date in mono.
- **Role card**: spiral-bound paper card; flips over its rings every 2.6s, with a `01 / 05` counter.
- **Ability card**: years, clouds and certifications over the portrait.
- **Hero strip**: three mono labels on a rule at the bottom of the first screen.
- **Door**: navy arch with grooves, brass nameplate, short summary, knob and a "Click to enter" tag.
  Opening it swings the leaf back on its hinge to a warm light and shows its room beside the doors.
- **Room**: title, mono subtitle and a checklist.
- **Story timeline**: sticky year, range and counter on the left; entries on a line on the right.
- **Project**: copy on the left, the system diagram on a screen with a stand on the right.

## Motion budget

Kept: 3D chapter journey (desktop, switchable), halftone portrait (scroll and pointer), role page
flip, doors, scroll-driven timeline tilt and rolling year, results count-up, skill playground,
reveal on scroll, portrait turning toward the cursor. All motion stops under
`prefers-reduced-motion`; the halftone and timeline tilt are skipped and everything is shown flat.

## Imagery

One real portrait in black and white, faded into the floor; with WebGL it is drawn by a halftone
shader. No stock illustrations or emoji icons. Project diagrams are inline SVG.
