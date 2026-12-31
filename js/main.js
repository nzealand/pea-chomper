(() => {
  const screens = {};
  document.querySelectorAll(".screen").forEach(s => { screens[s.id] = s; });
  function showScreen(id) {
    Object.values(screens).forEach(s => s.classList.remove("active"));
    screens[id].classList.add("active");
  }

  // ---------- Menu ----------
  document.getElementById("btn-start").addEventListener("click", () => {
    GameAudio.resume();
    showScreen("screen-player-photo");
    startCamera();
  });

  // ---------- Player photo capture ----------
  const videoPlayer = document.getElementById("video-player");
  const capCanvas = document.getElementById("canvas-player-capture");
  const preview = document.getElementById("canvas-head-preview");
  const btnTake = document.getElementById("btn-take-player-photo");
  const btnRetry = document.getElementById("btn-retry-camera");
  const btnRetake = document.getElementById("btn-retake-player-photo");
  const btnRedo = document.getElementById("btn-redo-points");
  const btnConfirm = document.getElementById("btn-confirm-player-photo");
  const hint = document.getElementById("player-photo-hint");

  const STEPS = [
    { key: "ear", color: "#ff5050", text: "Click your <strong>ear</strong>." },
    { key: "top", color: "#ffd23f", text: "Click the <strong>top of your head</strong> (hair included)." },
    { key: "nose", color: "#3ddc3d", text: "Click the <strong>tip of your nose</strong>." },
    { key: "chin", color: "#50a0ff", text: "Click the <strong>bottom of your chin</strong>." },
    { key: "back", color: "#ffffff", text: "Click the <strong>back of your head</strong>, where it sticks out most." }
  ];
  const pristinePhoto = document.createElement("canvas");
  let points = [];
  let head = null;

  function say(html) {
    hint.innerHTML = html;
    hint.classList.toggle("hidden", !html);
  }

  function startCamera() {
    btnRetry.classList.add("hidden");
    btnTake.disabled = true;
    say("");
    CameraCapture.start(videoPlayer).then(() => {
      btnTake.disabled = false;
    }).catch(err => {
      CameraCapture.stop();
      say(window.isSecureContext
        ? "The camera could not start. Allow camera access, then try again."
        : "Browsers only allow the camera over HTTPS or on localhost.");
      console.error(err);
      btnRetry.classList.remove("hidden");
    });
  }
  btnRetry.addEventListener("click", startCamera);

  function resetPoints() {
    points = [];
    head = null;
    preview.classList.add("hidden");
    btnConfirm.classList.add("hidden");
    btnRedo.classList.add("hidden");
  }

  btnTake.addEventListener("click", () => {
    if (!videoPlayer.videoWidth) return;
    CameraCapture.capture(videoPlayer, pristinePhoto);
    capCanvas.width = pristinePhoto.width;
    capCanvas.height = pristinePhoto.height;
    resetPoints();
    redrawCapture();

    videoPlayer.classList.add("hidden");
    capCanvas.classList.remove("hidden");
    btnTake.classList.add("hidden");
    btnRetake.classList.remove("hidden");
    say(STEPS[0].text);
  });

  btnRetake.addEventListener("click", () => {
    resetPoints();
    videoPlayer.classList.remove("hidden");
    capCanvas.classList.add("hidden");
    btnTake.classList.remove("hidden");
    btnRetake.classList.add("hidden");
    say("");
  });

  btnRedo.addEventListener("click", () => {
    resetPoints();
    redrawCapture();
    say(STEPS[0].text);
  });

  capCanvas.addEventListener("click", (e) => {
    if (points.length >= STEPS.length) return;
    const rect = capCanvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * capCanvas.width / rect.width;
    const y = (e.clientY - rect.top) * capCanvas.height / rect.height;
    points.push({ x, y });
    redrawCapture();
    btnRedo.classList.remove("hidden");
    if (points.length < STEPS.length) { say(STEPS[points.length].text); return; }

    head = Head.build(pristinePhoto, Object.fromEntries(STEPS.map((s, i) => [s.key, points[i]])));
    if (!head) { say("Those points do not look like a side profile. Press <strong>Redo points</strong>."); return; }
    drawPreview();
    say("This is your chomper.");
    btnConfirm.classList.remove("hidden");
  });

  function redrawCapture() {
    const ctx = capCanvas.getContext("2d");
    ctx.drawImage(pristinePhoto, 0, 0);
    const radius = Math.max(4, capCanvas.width / 100);
    points.forEach((p, i) => {
      ctx.fillStyle = STEPS[i].color;
      ctx.beginPath(); ctx.arc(p.x, p.y, radius, 0, Math.PI * 2); ctx.fill();
    });
  }

  function drawPreview() {
    const ctx = preview.getContext("2d");
    ctx.clearRect(0, 0, preview.width, preview.height);
    const s = preview.width / Math.max(head.width, head.height);
    ctx.save();
    ctx.translate(preview.width / 2, preview.height / 2);
    ctx.scale(s, s);
    ctx.translate(-head.width / 2, -head.height / 2);
    ctx.drawImage(head.skull, 0, 0);
    ctx.drawImage(head.jaw, 0, 0);
    ctx.restore();
    preview.classList.remove("hidden");
  }

  btnConfirm.addEventListener("click", () => {
    Game.setPlayerPhoto(head);
    CameraCapture.stop();
    showScreen("screen-ghost-photos");
  });

  // ---------- Ghost photos ----------
  const ghostImages = [null, null, null, null];
  const grid = document.getElementById("ghost-photo-grid");

  GHOST_COLORS.forEach((color, i) => {
    const slot = document.createElement("div");
    slot.className = "ghost-slot";
    slot.innerHTML = `
      <canvas width="120" height="120"></canvas>
      <label>Ghost ${i + 1}</label>
      <input type="file" accept="image/*">
    `;
    grid.appendChild(slot);
    const previewCanvas = slot.querySelector("canvas");
    const label = slot.querySelector("label");
    drawGhostPreview(previewCanvas, color, null);

    slot.querySelector("input").addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        ghostImages[i] = img;
        label.textContent = `Ghost ${i + 1}`;
        drawGhostPreview(previewCanvas, color, img);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        label.textContent = `Ghost ${i + 1}: that file could not be read`;
      };
      img.src = url;
    });
  });

  function drawGhostPreview(canvas, color, img) {
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, 120, 120);
    ctx.save();
    ctx.translate(60, 60);
    Ghost.paint(ctx, 50, { color, img });
    ctx.restore();
  }

  document.getElementById("btn-start-game").addEventListener("click", () => {
    showScreen("screen-game");
    Game.start(ghostImages);
  });

  // ---------- Game screen wiring ----------
  const canvasGame = document.getElementById("canvas-game");
  const hudScore = document.getElementById("hud-score");
  const hudLives = document.getElementById("hud-lives");

  Game.init(canvasGame, {
    onScoreChange: (score) => { hudScore.textContent = "Score: " + score; },
    onLivesChange: (lives) => { hudLives.textContent = "Lives: " + lives; },
    onGameOver: (score) => showEnd("Game Over", score),
    onWin: (score) => showEnd("You Win!", score)
  });

  document.querySelectorAll("#dpad button").forEach(btn => {
    const dirs = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
    const [x, y] = dirs[btn.dataset.dir];
    const fire = (e) => { e.preventDefault(); Game.setDpadDirection(x, y); };
    btn.addEventListener("click", fire);
    btn.addEventListener("touchstart", fire);
  });

  // ---------- End screen ----------
  function showEnd(title, score) {
    document.getElementById("end-title").textContent = title;
    document.getElementById("end-score").textContent = "Final score: " + score;
    showScreen("screen-end");
  }

  document.getElementById("btn-play-again").addEventListener("click", () => {
    showScreen("screen-game");
    Game.start(ghostImages);
  });
})();
