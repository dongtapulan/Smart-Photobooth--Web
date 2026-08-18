document.addEventListener("DOMContentLoaded", async () => {
  const video = document.getElementById("webcam");
  const canvas = document.getElementById("overlay-canvas");
  const statusText = document.getElementById("status-text");
  const frameOverlay = document.getElementById("frame-overlay");
  const frameSelect = document.getElementById("frame-select");
  const filterSelect = document.getElementById("filter-select");
  const captureBtn = document.getElementById("capture-btn");
  const countdownOverlay = document.getElementById("countdown-overlay");
  const flashEffect = document.getElementById("flash-effect");
  const emotionLabel = document.getElementById("emotion-label");
  const smileLabel = document.getElementById("smile-label");
  const gallery = document.getElementById("gallery");

  const camera = new CameraHandler(video);
  const detector = new FaceDetector();

  let isCapturing = false;
  let autoTriggerCooldown = false;

  // Web Audio API Context
  const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

  function playCountdownBeep() {
    if (audioCtx.state === "suspended") audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(880, audioCtx.currentTime); // A5 note
    gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.15);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.15);
  }

  function playShutterSound() {
    if (audioCtx.state === "suspended") audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(120, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(30, audioCtx.currentTime + 0.08);
    gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.08);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.08);
  }

  try {
    await camera.startStream();
    statusText.innerText = "Loading AI Face Detector...";
    await detector.init();
    statusText.innerText = "Ready! Smile wide or click 'Take Photo' to capture.";
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    startLoop();
  } catch (err) {
    statusText.innerText = "Error initializing camera or AI model.";
    console.error(err);
  }

  function startLoop() {
    function processVideo() {
      const timestamp = performance.now();
      const detection = detector.detectFrame(video, timestamp);

      if (detection) {
        emotionLabel.innerText = detection.emotion;
        smileLabel.innerText = `${Math.round(detection.smileScore * 100)}%`;

        if (detection.isSmiling && !isCapturing && !autoTriggerCooldown) {
          triggerCountdown();
        }
      }

      requestAnimationFrame(processVideo);
    }
    requestAnimationFrame(processVideo);
  }

  filterSelect.addEventListener("change", (e) => {
    video.style.filter = e.target.value;
  });

  frameSelect.addEventListener("change", (e) => {
    if (e.target.value === "none") {
      frameOverlay.classList.add("frame-hidden");
    } else {
      frameOverlay.src = e.target.value;
      frameOverlay.classList.remove("frame-hidden");
    }
  });

  captureBtn.addEventListener("click", () => {
    if (!isCapturing) triggerCountdown();
  });

  function triggerCountdown() {
    isCapturing = true;
    autoTriggerCooldown = true;
    let count = 3;

    countdownOverlay.classList.remove("hidden");
    countdownOverlay.innerText = count;
    playCountdownBeep();

    const timer = setInterval(() => {
      count--;
      if (count > 0) {
        countdownOverlay.innerText = count;
        playCountdownBeep();
      } else {
        clearInterval(timer);
        countdownOverlay.classList.add("hidden");
        takePhoto();
      }
    }, 1000);
  }

  function takePhoto() {
    playShutterSound();

    flashEffect.classList.remove("hidden");
    flashEffect.classList.add("flash-active");
    setTimeout(() => {
      flashEffect.classList.remove("flash-active");
      flashEffect.classList.add("hidden");
    }, 150);

    const snapCanvas = document.createElement("canvas");
    snapCanvas.width = video.videoWidth;
    snapCanvas.height = video.videoHeight;
    const snapCtx = snapCanvas.getContext("2d");

    snapCtx.translate(snapCanvas.width, 0);
    snapCtx.scale(-1, 1);
    snapCtx.filter = video.style.filter || "none";
    snapCtx.drawImage(video, 0, 0, snapCanvas.width, snapCanvas.height);

    if (frameSelect.value !== "none" && frameOverlay.complete) {
      snapCtx.setTransform(1, 0, 0, 1, 0, 0);
      snapCtx.filter = "none";
      snapCtx.drawImage(frameOverlay, 0, 0, snapCanvas.width, snapCanvas.height);
    }

    const imgData = snapCanvas.toDataURL("image/png");
    const img = document.createElement("img");
    img.src = imgData;
    gallery.prepend(img);

    isCapturing = false;
    setTimeout(() => {
      autoTriggerCooldown = false;
    }, 4000);
  }
});