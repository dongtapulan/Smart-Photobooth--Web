class FaceDetector {
  constructor() {
    this.landmarker = null;
  }

  async init() {
    // Access global MediaPipe Vision module loaded from CDN
    const { FilesetResolver, FaceLandmarker } = window.Vision || window;

    if (!FilesetResolver || !FaceLandmarker) {
      throw new Error("MediaPipe Vision bundle failed to expose global classes.");
    }

    const vision = await FilesetResolver.forVisionTasks(
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm"
    );

    this.landmarker = await FaceLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
        delegate: "GPU"
      },
      outputFaceBlendshapes: true,
      runningMode: "VIDEO",
      numFaces: 1
    });
  }

  detectFrame(videoElement, timestamp) {
    if (!this.landmarker) return null;
    const result = this.landmarker.detectForVideo(videoElement, timestamp);

    let isSmiling = false;
    let smileScore = 0;
    let emotion = "Neutral";

    if (result.faceBlendshapes && result.faceBlendshapes.length > 0) {
      const blendshapes = result.faceBlendshapes[0].categories;
      const smileLeft = blendshapes.find(b => b.categoryName === "mouthSmileLeft")?.score || 0;
      const smileRight = blendshapes.find(b => b.categoryName === "mouthSmileRight")?.score || 0;
      const jawOpen = blendshapes.find(b => b.categoryName === "jawOpen")?.score || 0;

      smileScore = (smileLeft + smileRight) / 2;

      if (smileScore > 0.35) {
        isSmiling = true;
        emotion = "Happy";
      } else if (jawOpen > 0.35) {
        emotion = "Surprised";
      }
    }

    return { isSmiling, smileScore, emotion, rawResult: result };
  }
}