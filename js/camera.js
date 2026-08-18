class CameraHandler {
  constructor(videoElement) {
    this.video = videoElement;
  }

  async startStream() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, facingMode: 'user' },
        audio: false
      });
      this.video.srcObject = stream;
      return new Promise((resolve) => {
        this.video.onloadedmetadata = () => resolve(this.video);
      });
    } catch (error) {
      console.error("Camera access error:", error);
      throw error;
    }
  }
}