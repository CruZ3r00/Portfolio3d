# Fingerprints

Every site you build with **scroll-craft** gets one row here, appended after it
ships. The registry exists so your next build can prove it is a different page
rather than a re-skin of one you already made.

This file is **yours**. It starts empty on purpose: the gate is about not
repeating *yourself*, so it has nothing to say until you have built something.

The rules and the gate live in the skill's
`references/uniqueness.md`. Short version:

**A new build must differ from EVERY row below on at least 4 of the 6
dimensions.** Four against each row individually, not four on average across the
table. If a planned build fails, change the plan. Never edit a row to make room
for it.

The six dimensions are: **grammar**, **nav treatment**, **hero device**,
**act-sequence shape**, **close pattern**, **signature move**.

Dimension 6 is free, because a signature move is unique by definition. So the
gate really asks for three more out of the remaining five, and a build that
changes only grammar and world will fail it.

---

## The registry

| Build | Grammar | Nav treatment | Hero device | Act-sequence shape | Close pattern | Signature move | World | Port |
|---|---|---|---|---|---|---|---|---|
| filippo-manzini | Continuous world (real-time WebGL, no video) | Clickable life-road map of stops along the bottom edge, labels on hover/focus | Live 3D avatar at his desk under the headline, world built up to where the scroll has reached | Present → portal (a lime panel fills the screen, then opens a hole onto the child) → childhood → dark-silence peak → walk through 4 stations → return to the same desk (12 vh + 1 landing, 6 segments) | Arrival at the opening place; the avatar offers a second controller (click = mail) | Scroll is a life timelapse: the avatar's age is its position on the road, and the world exists only up to the furthest point reached | Tiled road and four station props on an otherwise empty dark contour-line field, warm-to-lime road glow; the field bends and turns iridescent under the pointer (the field, its preloader and the portal follow layernine.it, from the package the user supplied); the avatar is the user's rigged .blend (all-black hoodie, face nudged towards his), aged by bone scaling; it stops at each station, climbs stairs through the studies and jumps before the close; the walk is speed-capped at a brisk pace and the copy follows the same playhead | Vite + React + R3F |


---

## What is taken

Add a bullet here whenever a build claims something a later build should avoid
reusing: a grammar, a nav treatment, a close pattern, a signature move, an
act-count-and-length band. The shared columns are what the next build inherits
as a constraint, so writing them down is the whole point.

- Grammar: continuous real-time 3D world (WebGL scene instead of scrubbed video).
- Nav: a bottom-edge map of the road, stops as buttons, current stop announced.
- Close: return to the opening location, with the CTA as an object the subject hands over.
- Signature: age/growth bound to scroll position, plus a world rebuilt up to the horizon at the peak.
- Transition: a full-screen colour panel that fills and empties to cut between eras (reference-led, see the row).
- Band: 6 segments over 12 vh + 1 landing.

---

## Appending a row

After shipping, add one line to the table and one bullet to **What is taken** if
the build claimed something new. Fill every column. Say what the build shares
with existing rows.

Rows are append-only. A build that has been superseded stays in the table,
because the space it occupies is still occupied.

---

## Worked example

The skill's author kept a registry of twelve builds across eight page grammars.
If you want to see what a filled-in table looks like, and which shapes tend to
collide, read `EXAMPLES.md` in the scroll-craft repository. Treat it as
illustration only: those rows are somebody else's builds and they do **not**
constrain yours.
