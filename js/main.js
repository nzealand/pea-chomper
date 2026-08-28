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
    CameraCapture.start(videoPlayer).catch(err => {
      alert("Camera access is required to play: " + err.message);
    });
  });

  // ---------- Player photo capture ----------
  const videoPlayer = document.getElementById("video-player");
  const capCanvas = document.getElementById("canvas-player-capture");
  const btnTake = document.getElementById("btn-take-player-photo");
  const btnRetake = document.getElementById("btn-retake-player-photo");
  const btnConfirm = document.getElementById("btn-confirm-player-photo");
  const hint = document.getElementById("player-photo-hint");

  let pristinePhoto = document.createElement("canvas");
  let points = []; // [{x,y}, {x,y}] hinge then chin, in image pixel space

  btnTake.addEventListener("click", () => {
    CameraCapture.capture(videoPlayer, pristinePhoto);
    capCanvas.width = pristinePhoto.width;
    capCanvas.height = pristinePhoto.height;
    redrawCapture();

    videoPlayer.classList.add("hidden");
    capCanvas.classList.remove("hidden");
    btnTake.classList.add("hidden");
    btnRetake.classList.remove("hidden");
    hint.classList.remove("hidden");
    points = [];
  });

  btnRetake.addEventListener("click", () => {
    points = [];
    videoPlayer.classList.remove("hidden");
    capCanvas.classList.add("hidden");
    btnTake.classList.remove("hidden");
    btnRetake.classList.add("hidden");
    btnConfirm.classList.add("hidden");
    hint.classList.add("hidden");
  });

  capCanvas.addEventListener("click", (e) => {
    if (points.length >= 2) return;
    const rect = capCanvas.getBoundingClientRect();
    const scaleX = capCanvas.width / rect.width;
    const scaleY = capCanvas.height / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;
    points.push({ x, y });
    redrawCapture();
    if (points.length === 2) btnConfirm.classList.remove("hidden");
  });

  function redrawCapture() {
    const ctx = capCanvas.getContext("2d");
    ctx.drawImage(pristinePhoto, 0, 0);
    if (points[0]) {
      ctx.fillStyle = "#ff5050";
      ctx.beginPath(); ctx.arc(points[0].x, points[0].y, 6, 0, Math.PI * 2); ctx.fill();
    }
    if (points[1]) {
      ctx.fillStyle = "#50a0ff";
      ctx.beginPath(); ctx.arc(points[1].x, points[1].y, 6, 0, Math.PI * 2); ctx.fill();
    }
  }

  btnConfirm.addEventListener("click", () => {
    Game.setPlayerPhoto(pristinePhoto, points[0], points[1]);
    CameraCapture.stop();
    showScreen("screen-ghost-photos");
  });

  // ---------- Ghost photos ----------
  const GHOST_NAMES = ["Ghost 1", "Ghost 2", "Ghost 3", "Ghost 4"];
  const GHOST_COLORS = ["#ff5050", "#ffb0ff", "#50e0ff", "#ffb050"];
  const ghostImages = [null, null, null, null];
  const grid = document.getElementById("ghost-photo-grid");

  GHOST_NAMES.forEach((name, i) => {
    const slot = document.createElement("div");
    slot.className = "ghost-slot";
    slot.innerHTML = `
      <canvas width="120" height="120"></canvas>
      <label>${name}</label>
      <input type="file" accept="image/*" capture="environment">
    `;
    grid.appendChild(slot);
    const previewCanvas = slot.querySelector("canvas");
    drawGhostPlaceholder(previewCanvas, GHOST_COLORS[i]);

    slot.querySelector("input").addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const img = new Image();
      img.onload = () => {
        ghostImages[i] = img;
        const ctx = previewCanvas.getContext("2d");
        ctx.clearRect(0, 0, 120, 120);
        const s = 120 / Math.max(img.width, img.height);
        ctx.drawImage(img, (120 - img.width * s) / 2, (120 - img.height * s) / 2, img.width * s, img.height * s);
      };
      img.src = URL.createObjectURL(file);
    });
  });

  function drawGhostPlaceholder(canvas, color) {
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, 120, 120);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(60, 55, 40, Math.PI, 0);
    ctx.lineTo(100, 95);
    ctx.lineTo(80, 80);
    ctx.lineTo(60, 95);
    ctx.lineTo(40, 80);
    ctx.lineTo(20, 95);
    ctx.closePath();
    ctx.fill();
  }

  document.getElementById("btn-start-game").addEventListener("click", () => {
    showScreen("screen-game");
    Game.start();
    ghostImages.forEach((img, i) => { if (img) Game.setGhostPhoto(i, img); });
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
    Game.start();
  });
})();
