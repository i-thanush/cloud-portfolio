# How the interactive parts work

Everything below is in [`src/app.ts`](../src/app.ts) (strict TypeScript, compiled to `site/app.js`)
and [`site/styles.css`](../site/styles.css). There are no libraries. Each effect only *enhances*
the page: with JavaScript off, or with reduced motion requested, the content is all still there.

## 1. Design tokens and dark chapters

All colours come from a handful of raw tokens on `:root` (`--bg-rgb`, `--acc-rgb`, `--fg-rgb` …).
Everything else is derived from them, for example `--line: rgb(var(--fg-rgb) / .09)`.

A "dark chapter" (`.band-dark`) re-points the same tokens to a deep teal ground. One catch worth
knowing: a custom property that uses `var()` is resolved **where it is declared** and children
inherit the result. So `.band-dark` must re-declare the derived tokens (`--bg`, `--line`, …), not
only the raw ones, or they would keep the light values computed on `:root`.

## 2. Portrait that turns toward the cursor

The hero listens for `pointermove`, keeps a *target* position (where the pointer is) and a
*current* position, and each animation frame moves current 8% of the way to target. That
"lerp" gives smooth, slightly lagging motion. The current position becomes a CSS
`rotateY()/rotateX()` on the portrait inside a `perspective` container. The loop stops itself
when current is close enough to target, so nothing runs while the pointer is still.

## 3. Ink trail

A canvas sits behind the hero content. Each pointer move drops small radial-gradient "blobs"
along the path, spaced about 6 px apart so fast strokes don't leave gaps; faster strokes get
bigger blobs. Every frame each blob grows slightly and fades. CSS does the rest:
`filter: blur(6px)` melts overlapping blobs into one stroke and `mix-blend-mode: multiply`
makes it sit on the page like ink rather than paint. The blob list is capped at 400 and the
loop stops when the last blob fades.

## 4. Skill playground (tiny physics engine)

Each chip is a box with position and velocity. Per frame:

1. **Integrate:** add gravity to vertical velocity, apply a little friction, move.
2. **Walls:** clamp to the box and reverse velocity, keeping a fraction (`BOUNCE`).
3. **Collisions:** for each overlapping pair, push them apart along the axis with the
   *smaller* overlap (the cheapest way out), split by "mass" — a held chip has zero mass so
   it is never pushed.
4. **Render:** write `transform: translate(x, y)` (cheap for the browser; no layout).

Dragging uses pointer capture, so the chip keeps following even if the pointer leaves it. On
release the chip keeps the pointer's last movement as its velocity: that is the "throw". The
loop sleeps when everything is still, and only starts when the box scrolls into view.

## 5. 360° tool ring

Eight labels are placed with `rotateY(n × 45°) translateZ(radius)` inside a
`transform-style: preserve-3d` parent that spins. `backface-visibility: hidden` hides the
labels while they are behind the portrait.

## 6. Scroll-driven motion

The reading progress bar and the hero's "recede" effect use CSS scroll timelines
(`animation-timeline: scroll()` / `view()`), wrapped in `@supports`. Browsers without them fall
back to a small script for the progress bar and simply skip the recede effect.

## 7. Accessibility checklist used throughout

Keyboard-operable tabs (arrows, Home, End), skip link, visible focus, 44 px touch targets,
decorative layers marked `aria-hidden`, and everything still readable with scripts off. All of
it is checked by the Playwright tests in [`tests/site.test.mjs`](../tests/site.test.mjs).

## 8. 3D scroll journey

Every top-level section becomes a "station" inside one `transform-style: preserve-3d` world under
a `perspective` container. Each station gets a fixed 3D pose along a winding path. The page keeps
its native scrollbar; scroll position maps to a camera position between stations, holding still
for the first 35% of each segment so there is time to read, then easing on. The world is moved
the opposite way so the current station faces you square-on. Stations behind the camera fade out
and stop receiving clicks. Links, keyboard focus and the side dots all move the camera.

**Smooth scrolling feel** (the idea behind libraries like Lenis): the camera doesn't jump to the
scroll position; each frame it moves 12% of the way there. The scrollbar, keyboard and screen
readers keep working natively because the scrolling itself is never hijacked.

## 9. 3D point network (the idea behind Vanta-style backgrounds)

Points live in a 3D box that rotates slowly and tilts toward the pointer. Each frame, every point
is rotated (two 2D rotations: around Y, then X) and projected with perspective
(`scale = F / (F + z)`), so far points are smaller and fainter. The rotation is rigid, so the
pairs of points close enough to be linked never change; they are computed once on resize.

## 10. Decoding headings (a classic text effect)

When a section title comes into view, each letter shows random glyphs and locks into place from
left to right over about 650 ms. The real text is set as `aria-label` first, so screen readers
only ever hear the title.

## 11. 3D card slider

The certifications row is a native horizontal scroller with scroll-snap, so it works by touch
and without the script. On each scroll frame, every card's distance from the centre (in card
widths) sets its `rotateY`, depth and scale. Buttons and arrow keys scroll exactly one card.
