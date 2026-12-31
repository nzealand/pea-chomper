// Thin wrapper around getUserMedia. Everything stays local to the browser tab;
// nothing captured here is ever sent to a server.
const CameraCapture = (() => {
  let stream = null;

  async function start(videoEl) {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "user", width: { ideal: 720 }, height: { ideal: 720 } },
      audio: false
    });
    videoEl.srcObject = stream;
    await videoEl.play();
  }

  function stop() {
    if (stream) {
      stream.getTracks().forEach(t => t.stop());
      stream = null;
    }
  }

  // Draws the current video frame into `canvas` at the video's native
  // resolution (capped) and returns the canvas.
  function capture(videoEl, canvas) {
    const w = videoEl.videoWidth || 480;
    const h = videoEl.videoHeight || 480;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(videoEl, 0, 0, w, h);
    return canvas;
  }

  return { start, stop, capture };
})();
