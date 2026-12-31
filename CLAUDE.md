# Pea Chomper

A browser maze game in plain HTML, CSS and JavaScript. The player photographs their
own head in profile and marks the jaw hinge and chin, and that photo becomes the
chomping character. Each of the four ghosts can optionally wear an uploaded photo.
The goal is to eat every pea while avoiding ghosts, with 3 lives. Power peas make
ghosts edible for 6 seconds.

Photos stay in the browser. The code makes no network requests; keep it that way,
since the menu screen promises it.

The maze and synthesized sounds are original. Do not add trademarked names,
layouts, sounds or assets.

`v1/` is a frozen copy of the project at commit a9af190. Never edit it; work on the
files in the project root, and leave `v1/` out of searches. Git does not carry the
read-only permission to other clones.

## Original request

From the owner's prompt: a Pac-Man-like game with nothing copyrighted or trademarked
from Pac-Man; the player's own face, cropped out of the photo, as the character; it
faces the way it moves and wiggles in death throes; peas for dots; generic or
Halloween-style ghosts. ("me-chomper" in that prompt was a parallel Codex attempt.)

Choices made on the owner's "fix it all", which they may revisit: side profile with
hinged jaw, face tilts for up and down, sheet ghosts in white, green, lavender and
butter.

## Running

No build step, dependencies, package manager or tests. Serve the folder and open it:

    python3 -m http.server 8000   # then http://localhost:8000

The camera (`getUserMedia`) needs a secure context: `localhost` or HTTPS.

## Structure

Scripts are classic `<script>` tags sharing global scope, so **load order in
`index.html` matters**: audio, camera, maze, head,
player, ghost, game, main.

| File | Contents |
|---|---|
| `index.html` | Five screens (menu, player photo, ghost photos, game, end); `.active` picks the visible one |
| `js/main.js` | Screen flow, photo capture and five profile clicks, ghost uploads, d-pad, HUD |
| `js/game.js` | `Game`: loop, scoring, lives, death animation timer, ghost phases, collisions, keyboard |
| `js/maze.js` | `Maze` and globals `TILE` (20px), `COLS` (19), `ROWS` (21), `CELL`; layout, `advance` (movement), `nextStep` (pathfinding) |
| `js/head.js` | `Head.build`: cuts the head out of the photo, mirrors it to face right, splits skull and jaw |
| `js/player.js` | `Player`: input, facing, chomp and death drawing |
| `js/ghost.js` | `Ghost`, `GHOST_MODE`, `GHOST_COLORS`, `GHOST_HOME`: targeting and `Ghost.paint` |
| `js/camera.js` | `CameraCapture`: start, capture, stop |
| `js/audio.js` | `GameAudio`: WebAudio beeps |
| `style.css` | All styling |

Positions are pixel centres (`px`, `py`). Move entities only through `Maze.advance`,
which stops at each tile centre and works at any frame rate. Row 10 is a
wrap-around tunnel. The centre block is solid; eaten ghosts return to
`GHOST_HOME` just above it. Scoring: pea 10, power pea 50, ghosts 200 x combo
(200, 400, 600, 800).

Flow: `main.js` calls `Game.init` once, `setPlayerPhoto(head)` on confirm, then
`start(ghostImages)`.

## Testing and limits

No test suite. The last changes were checked with throwaway Node simulations and a
headless Firefox screenshot using a drawn stand-in face. Not yet checked: a real
camera, a real photo, touch controls, or a person playing it.

The crop is an outline drawn through the five clicks, not face detection, so a
little background can show around hair and neck.
