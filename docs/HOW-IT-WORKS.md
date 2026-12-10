# How the interactive parts work

Everything below is in [`src/app.ts`](../src/app.ts) (strict TypeScript, compiled to `site/app.js`)
and [`site/styles.css`](../site/styles.css). There are no libraries. Each effect only *enhances*
the page: with JavaScript off, or with reduced motion requested, the content is all still there.

## 1. Design tokens and dark chapters

All colours come from a handful of raw tokens on `:root` (`--bg-rgb`, `--acc-rgb`, `--fg-rgb` …).
Everything else is derived from them, for example `--line: rgb(var(--fg-rgb) / .09)`.

A "dark chapter" (`.band-dark`) re-points the same tokens to a deeper charcoal ground. One catch worth
knowing: a custom property that uses `var()` is resolved **where it is declared** and children
inherit the result. So `.band-dark` must re-declare the derived tokens (`--bg`, `--line`, …), not
only the raw ones, or they would keep the values computed on `:root`.

**The lights.** The pull cord in the nav sets `data-theme="light"` on `<html>`, and a
`:root[data-theme="light"]` block re-points the same raw tokens to an ivory room. `boot.js` reads
the saved choice before first paint so the page never flashes the wrong colours.

## 2. Portrait that turns toward the cursor

The hero listens for `pointermove`, keeps a *target* position (where the pointer is) and a
*current* position, and each animation frame moves current 8% of the way to target. That
"lerp" gives smooth, slightly lagging motion. The current position becomes a CSS
`rotateY()/rotateX()` on the portrait inside a `perspective` container. The loop stops itself
when current is close enough to target, so nothing runs while the pointer is still.

## 3. Halftone shader on the portrait

The portrait is uploaded once as a WebGL texture. The fragment shader runs for every pixel of the
canvas: it turns the pixel's position onto a grid rotated 45° (like print screens), finds the
centre of its cell, reads the photo's brightness there and draws a round dot whose radius grows
with that brightness (`r = sqrt(lum) × 0.64`), in the page's ink on the page's paper colour.
A `mixv` uniform blends from the plain black-and-white photo to the halftone; it rises as you
scroll out of the hero, and the cells grow at the same time, so the portrait dissolves into print.
Around the pointer a soft lens shows the halftone early. The canvas only redraws on scroll,
pointer move, resize or a lights change. Without WebGL, or with reduced motion, the photo stays.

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

## 5. Story timeline (scroll-driven 3D)

A reading line sits 42% down the window (or 35% down the timeline when it scrolls on its own
inside the 3D journey). Every scroll frame, each entry's distance from that line becomes CSS
variables for `rotateX`, `translateZ`, opacity and a slight blur, so entries above and below tilt
back while the one on the line faces you. The nearest entry is the current one: the big year rolls
over, and the date range and `01 / 03` counter follow it. Clicking an entry or pressing the arrow
keys brings it to the line. Every entry keeps its full text; hover or focus sharpens any of them.

## 6. Scroll-driven motion

The reading progress bar uses a CSS scroll timeline
(`animation-timeline: scroll()` / `view()`), wrapped in `@supports`. Browsers without them fall
back to a small script. The halftone portrait and the story timeline are scroll-driven in script (sections 3 and 5).

## 7. Accessibility checklist used throughout

Keyboard-operable timeline (arrows, Home, End), doors as buttons with `aria-expanded`, a pull cord with `aria-pressed`, skip link, visible focus, 44 px touch targets,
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

## 9. Doors and rooms

Each door is a `<button>` with `aria-controls` pointing at its room. Opening one sets
`aria-expanded`, shows its room and hides the others. The door leaf is a child with
`transform-origin: 0 50%` that rotates on its hinge (`rotateY(-58deg)`) in a `perspective`
parent, revealing a warm radial-gradient "light" painted behind it. Without the script every
room is shown.

## 10. Spiral-bound role card

The rings are two repeating backgrounds on a pseudo-element: small round holes
(`radial-gradient`) and metal loops (`repeating-linear-gradient`). Each role change flips the
page over its top edge (`transform-origin: 50% 0`, `rotateX`) and updates the `01 / 05` counter.

## 11. 3D card slider

The certifications row is a native horizontal scroller with scroll-snap, so it works by touch
and without the script. On each scroll frame, every card's distance from the centre (in card
widths) sets its `rotateY`, depth and scale. Buttons and arrow keys scroll exactly one card.
