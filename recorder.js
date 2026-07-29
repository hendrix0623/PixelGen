/* ==========================================================================
   RECORDER.JS - 畫布影音錄製與影片匯出引擎 (MediaRecorder)
   ========================================================================== */

export class CanvasRecorder {
  constructor(canvas, fps = 30) {
    this.canvas = canvas;
    this.fps = fps;
    this.mediaRecorder = null;
    this.recordedChunks = [];
    this.isRecording = false;
    this.timer = null;
  }

  // 取得瀏覽器支援的最佳影片格式與 MIME Type
  getBestMimeType() {
    const types = [
      'video/mp4;codecs=h264',
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm',
      'video/ogg'
    ];

    for (const type of types) {
      if (MediaRecorder.isTypeSupported(type)) {
        return type;
      }
    }
    return '';
  }

  // 開始錄製
  // duration: 錄製長度 (秒)，如果為 0 則代表手動停止
  start(duration, onProgress, onComplete) {
    if (this.isRecording) return;

    this.recordedChunks = [];
    
    // 從 canvas 擷取 30fps 影像流
    const stream = this.canvas.captureStream(this.fps);
    const mimeType = this.getBestMimeType();

    if (!mimeType) {
      alert('您的瀏覽器不支援 Canvas 錄製功能！');
      return;
    }

    const options = { mimeType, videoBitsPerSecond: 5000000 }; // 5 Mbps 高畫質
    
    try {
      this.mediaRecorder = new MediaRecorder(stream, options);
    } catch (e) {
      console.warn('使用指定參數建立 MediaRecorder 失敗，嘗試使用瀏覽器預設值：', e);
      this.mediaRecorder = new MediaRecorder(stream);
    }

    this.mediaRecorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) {
        this.recordedChunks.push(event.data);
      }
    };

    this.mediaRecorder.onstop = () => {
      this.isRecording = false;
      clearInterval(this.timer);
      
      const blob = new Blob(this.recordedChunks, { type: this.mediaRecorder.mimeType });
      const extension = this.mediaRecorder.mimeType.includes('mp4') ? 'mp4' : 'webm';
      const url = URL.createObjectURL(blob);
      
      // 自動觸發下載
      const a = document.createElement('a');
      a.href = url;
      a.download = `pixelcraft_${Date.now()}.${extension}`;
      document.body.appendChild(a);
      a.click();
      
      // 清理資源
      setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        if (onComplete) onComplete();
      }, 100);
    };

    // 開始錄製並每 250ms 切分一次 chunk
    this.mediaRecorder.start(250);
    this.isRecording = true;
    
    const startTime = Date.now();
    const totalDurationMs = duration * 1000;

    // 定時更新錄製進度
    if (duration > 0) {
      this.timer = setInterval(() => {
        const elapsedMs = Date.now() - startTime;
        const percent = Math.min(100, (elapsedMs / totalDurationMs) * 100);
        const elapsedSec = (elapsedMs / 1000).toFixed(1);

        if (onProgress) {
          onProgress(percent, elapsedSec);
        }

        if (elapsedMs >= totalDurationMs) {
          this.stop();
        }
      }, 100);
    }
  }

  // 停止錄製
  stop() {
    if (!this.isRecording) return;
    if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
      this.mediaRecorder.stop();
    }
  }
}
