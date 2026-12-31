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

Summarised from the prompt the owner shared. It called the game "me-chomper", which
was a parallel Codex attempt; this project is Pea Chomper. Status is from reading
the code.

| Asked for | Status |
|---|---|
| A Pac-Man-like game and maze, with nothing copyrighted or trademarked from Pac-Man | Own name, maze and sounds. See the resemblance note below |
| A photo of the player becomes the character | Done, as a profile photo with two jaw clicks |
| Only the face, with everything outside it cropped out | **Missing.** The whole camera frame is drawn, background included (`js/player.js:118`, `:129`) |
| The face turns to match movement ("moves left the photo faces left, etc") | Partial. Left and right flip (see bug 6); up and down keep the last horizontal facing |
| On death, the photo wiggles and jiggles in death throes | **Missing.** Positions reset, or the end screen appears, at once (`js/game.js:127-139`) |
| The dots are peas | Done |
| Ghosts that are Halloween-style or generic, not Pac-Man's | Partial. See below |

Resemblance note: the ghost silhouette (domed head, scalloped hem), the four colors
(red, pink, cyan, orange in `js/game.js:22-25`) and the yellow wedge fallback in
`js/player.js:86-100` are all close to Pac-Man's.

## Open questions

Not yet answered by the owner.

1. Face: keep the side profile with hinged jaw, cropped to the head (suggested), or
   a front-facing photo cropped to an oval?
2. Should the face also tilt when moving up or down? (Suggested: yes.)
3. Ghosts: is an original sheet-ghost design with hollow eyes and open mouth OK?

## Running

No build step, dependencies, package manager or tests. Serve the folder and open it:

    python3 -m http.server 8000   # then http://localhost:8000

The camera (`getUserMedia`) needs a secure context: `localhost` or HTTPS.

## Structure

Scripts are classic `<script>` tags sharing global scope, so **load order in
`index.html` matters**: audio, camera, maze, player, ghost, game, main.

| File | Contents |
|---|---|
| `index.html` | Five screens (menu, player photo, ghost photos, game, end); `.active` picks the visible one |
| `js/main.js` | Screen flow, photo capture and jaw clicks, ghost uploads, d-pad, HUD |
| `js/game.js` | `Game`: loop, scoring, lives, scatter/chase/fright phases, collisions, keyboard |
| `js/maze.js` | `Maze` and globals `TILE` (20px), `COLS` (19), `ROWS` (21), `CELL`; layout built in code |
| `js/player.js` | `Player`: grid movement, photo split into head and rotating jaw |
| `js/ghost.js` | `Ghost` and `GHOST_MODE`: targeting, movement, drawing |
| `js/camera.js` | `CameraCapture`: start, capture, stop |
| `js/audio.js` | `GameAudio`: WebAudio beeps |
| `style.css` | All styling |

Positions are pixel centres (`px`, `py`); turns happen at tile centres. Row 10 is a
wrap-around tunnel. Scoring: pea 10, power pea 50, ghosts 200 x combo (200, 400,
600, 800).

Flow: `main.js` calls `Game.init` once, `setPlayerPhoto` on confirm, then `start()`
and `setGhostPhoto` (in that order, because `start()` recreates the ghosts).

## Known bugs

As of commit d0e2af9. "Simulated" means reproduced by running the game scripts in
Node with stubbed browser objects; nothing has been checked in a real browser.

### Game-breaking

1. **Ghosts do not leave their spawn points** (simulated at 30, 60, 120 and 144 Hz).
   `Ghost.update` (`js/ghost.js:75-86`) treats a ghost as at the tile centre if it is
   within `max(2, speed * dt)` px. One frame's step is no bigger than that, so the
   next frame snaps it back to the centre. Ghosts jitter in place, so the player
   cannot lose a life or eat a ghost. Uneven frame times below about 39 fps could
   let one slip out. A fix should detect crossing the centre, or only decide once
   per tile.
2. **Ghosts spawn inside walls** (simulated). All four spawns (`js/game.js:21-26`)
   lie in the centre block that `pillar(9, 8, 11, 10)` fills with wall
   (`js/maze.js:54`). They can step out, but the block is not a real ghost house.
3. **Eaten ghosts never revive** (simulated). Their target `(9, 10)` and the revive
   tiles (`js/ghost.js:43`, `:83`) are inside that block, which ghosts cannot
   re-enter. The eyes wander until a life is lost or a new game starts. This is
   hidden by bug 1 and will show once it is fixed, so fix 1-3 together.

### Other

4. **Keypress error before the photo step** (simulated). Arrows or WASD on the first
   screens throw, because `player` is still undefined (`js/game.js:42`).
5. **Game keys are captured on every screen** once a player exists:
   `preventDefault` blocks arrow-key scrolling outside the game. WASD is also
   ignored with Caps Lock or Shift.
6. **Left-facing profile photos chomp wrongly.** The jaw rotation and left/right
   flip in `js/player.js:102-129` assume the face points right, but the instructions
   do not say which way to face.
7. **Camera failure is a dead end.** After the alert (`js/main.js:13-15`) the player
   stays on the photo screen with no retry. "Take Photo" still works and captures a
   blank frame, as it also does if clicked before the video is ready.
8. **Ghost "upload" may force the camera on phones**: the file input has
   `capture="environment"` (`js/main.js:96`), though the screen says to upload.

### Minor

- Ghost image object URLs are never revoked, and unreadable files fail silently
  (`js/main.js:105-113`).
- Unused: `GameAudio.chomp`, `Player.lives`, and the fallback circle muncher in
  normal flow (a photo is required to get past step 1).
- Stale comments: `js/game.js:75-76` contradicts itself about when ghost photos are
  attached; `js/player.js:2` says the mouth line is user-marked, but it is the
  midpoint of the two clicks.
