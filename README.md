# Math Games

A small collection of single-file, browser-based math games with a bright,
child-friendly theme. No build step, no dependencies — open a `.html` file
directly, or open `index.html` to browse all of them.

Works on desktop and touchscreens/tablets (drag-and-drop uses Pointer Events).

## Play

Open `index.html` — it links out to every game below.

- **Factoring Trinomials** (`factoring-trinomials.html`) — Grade 11–12. Arrange
  algebra tiles into a rectangle to factor `x² + bx + c`.
- **Completing the Square** (`completing-the-square.html`) — Grade 11–12.
  Arrange algebra tiles into a perfect square.
- **Block Party — Prime or Composite?** (`prime-composite.html`) — younger
  kids. Build rectangles out of blocks to test whether a number is prime or
  composite.
- **Halving Towers** (`halving-towers.html`) — younger kids. Split a tower of
  blocks evenly into two, then write the number sentence.
- **Step Chain** (`step-chain.html`) — Grade 10–11 Physics. Drag a chain through
  adjacent blocks on a 3×4 board to put the solution steps in order (formula,
  substitution, answer), avoiding blocks with common mistakes. Three lives.
- **Jelly Slash** (`jelly-slash.html`) — ages 4 to 7. Slide a sword down a 3D path, slice
  the jellies, dodge the striped walls. Twenty levels.
- **Turbo Coast** (`turbo-coast.html`) — ages 4 to 7. 3D arcade car racing: drag to steer,
  tap for nitro. Ten races, ten cars.
- **Shadow Sparks** (`shadow-sparks.html`) — ages 4 to 7. Side-view shadow fighting with
  big buttons. Twenty opponents, eleven looks.

All three ask three spoken questions per level. Right answers earn stars, and the 15 stars in a
set of five levels win a real prize that a grown-up picks (the **Grown-ups** button on the
game's menu). The shared code is `learn-and-win.js`.

## Development

See `CLAUDE.md` for the shared visual theme and the algebra-tile engine
contract that `factoring-trinomials.html` and `completing-the-square.html`
are both built on.
