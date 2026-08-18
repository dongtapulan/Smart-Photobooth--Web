document.addEventListener("DOMContentLoaded", async () => {
  const video = document.getElementById("webcam");
  const canvas = document.getElementById("overlay-canvas");
  const statusText = document.getElementById("status-text");
  const frameOverlay = document.getElementById("frame-overlay");
  const frameSelect = document.getElementById("frame-select");
  const filterSelect = document.getElementById("filter-select");
  const countdownOverlay = document.getElementById("countdown-overlay");
  const flashEffect = document.getElementById("flash-effect");
  const emotionLabel = document.getElementById("emotion-label");
  const smileLabel = document.getElementById("smile-label");
  const gallery = document.getElementById("gallery");

  const camera = new CameraHandler(video);
  const detector = new FaceDetector();

  let isCapturing = false;
  let autoTriggerCooldown = false;
  let countdownTimer = null;

  // Web Audio Context
  const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

  function playSound(freq, duration, type = "sine") {
    if (audioCtx.state === "suspended") audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  }

  try {
    await camera.startStream();
    statusText.innerText = "Loading AI Face Detector...";
    await detector.init();
    statusText.innerText = "Ready! Smile wide to trigger automatic photo capture.";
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

        // Trigger capture purely on smile detection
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

  function triggerCountdown() {
    isCapturing = true;
    autoTriggerCooldown = true;
    let count = 3;

    countdownOverlay.classList.remove("hidden");
    countdownOverlay.innerText = count;
    playSound(880, 0.15); // Countdown beep

    countdownTimer = setInterval(() => {
      count--;
      if (count > 0) {
        countdownOverlay.innerText = count;
        playSound(880, 0.15);
      } else {
        clearInterval(countdownTimer);
        countdownTimer = null;
        countdownOverlay.classList.add("hidden");
        takePhoto();
      }
    }, 1000);
  }

  function takePhoto() {
    playSound(120, 0.08, "triangle"); // Shutter sound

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

    // Auto-download captured photo
    const fileName = `photobooth_${Date.now()}.png`;
    downloadImage(imgData, fileName);

    // Append to Gallery
    const card = document.createElement("div");
    card.style.display = "flex";
    card.style.flexDirection = "column";
    card.style.gap = "5px";

    const img = document.createElement("img");
    img.src = imgData;

    const downloadLink = document.createElement("a");
    downloadLink.href = imgData;
    downloadLink.download = fileName;
    downloadLink.innerText = "⬇ Save Photo";
    downloadLink.style.cssText = "color: #007acc; text-decoration: none; font-size: 0.8rem; text-align: center;";

    card.appendChild(img);
    card.appendChild(downloadLink);
    gallery.prepend(card);

    isCapturing = false;
    setTimeout(() => {
      autoTriggerCooldown = false;
    }, 4000);
  }

  function downloadImage(dataUrl, filename) {
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
});