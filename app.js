/* ==========================================================================
   APP.JS - 狀態調配器、事件綁定與動畫彩現迴圈 (Orchestrator)
   ========================================================================== */

import { processPixelArt } from './pixelator.js';
import { weatherSystem, updateLightPulse, applyChromaticAberration, drawCRTPostEffects } from './effects.js';
import { CanvasRecorder } from './recorder.js';

// --- 全域狀態定義 ---
const state = {
  activeSourceType: 'preset', // 'preset' | 'image' | 'video'
  presetName: 'forest',       // 預設為奇幻森林: 'forest' | 'sky' | 'fairy'
  aspectRatio: '9-16',        // 'original' | '9-16' | '1-1'
  resolution: 128,            // 寬度像素 (16 - 512)
  
  params: {
    palette: 'elvenForest',    // 預設為精靈之森
    dither: 'none',
    ditherSpread: 1.0,
    outline: false,
    outlineThreshold: 50,
    brightness: 100,
    contrast: 100,
    saturation: 100,
    weather: 'none',
    particleDensity: 35,      // 粒子數量/密度
    particleSpeed: 1.0,        // 粒子移動速度
    particleSize: 1,          // 粒子顆粒大小
    etherealGlow: 0,          // 精靈柔光 (0% - 100%)
    neonFlicker: true,        // 光影律動開關
    scanlines: 30,
    chroma: 0.5,
    crtCurvature: true
  },
  
  isPlaying: true,
  isComparing: false,
  isRecording: false,
  
  // 媒體元素快取
  loadedImages: {}, // 儲存預載入與使用者上傳的 Image 物件
  activeMediaElement: null, // 當前渲染源 (Image 或 Video)
  
  frameCount: 0,
  fps: 60,
  lastFpsUpdate: 0,
  fpsFrameCount: 0
};

// --- DOM 元素選取 ---
const DOM = {
  dropZone: document.getElementById('dropZone'),
  fileInput: document.getElementById('fileInput'),
  presetBtns: document.querySelectorAll('.preset-btn'),
  aspectBtns: document.querySelectorAll('.aspect-btn'),
  
  paramResolution: document.getElementById('paramResolution'),
  valResolution: document.getElementById('valResolution'),
  
  paramPalette: document.getElementById('paramPalette'),
  paramDither: document.getElementById('paramDither'),
  ditherSpreadGroup: document.getElementById('ditherSpreadGroup'),
  paramDitherSpread: document.getElementById('paramDitherSpread'),
  valDitherSpread: document.getElementById('valDitherSpread'),
  
  paramOutline: document.getElementById('paramOutline'),
  outlineOptionsGroup: document.getElementById('outlineOptionsGroup'),
  paramOutlineThreshold: document.getElementById('paramOutlineThreshold'),
  valOutlineThreshold: document.getElementById('valOutlineThreshold'),
  
  paramBrightness: document.getElementById('paramBrightness'),
  valBrightness: document.getElementById('valBrightness'),
  paramContrast: document.getElementById('paramContrast'),
  valContrast: document.getElementById('valContrast'),
  paramSaturation: document.getElementById('paramSaturation'),
  valSaturation: document.getElementById('valSaturation'),
  
  // 氣氛 FX 控制項
  paramWeather: document.getElementById('paramWeather'),
  paramParticleDensity: document.getElementById('paramParticleDensity'),
  valParticleDensity: document.getElementById('valParticleDensity'),
  particleDensityGroup: document.getElementById('particleDensityGroup'),
  
  paramParticleSpeed: document.getElementById('paramParticleSpeed'),
  valParticleSpeed: document.getElementById('valParticleSpeed'),
  particleSpeedGroup: document.getElementById('particleSpeedGroup'),
  
  paramParticleSize: document.getElementById('paramParticleSize'),
  valParticleSize: document.getElementById('valParticleSize'),
  particleSizeGroup: document.getElementById('particleSizeGroup'),
  
  paramEtherealGlow: document.getElementById('paramEtherealGlow'),
  valEtherealGlow: document.getElementById('valEtherealGlow'),

  paramNeonFlicker: document.getElementById('paramNeonFlicker'),
  paramScanlines: document.getElementById('paramScanlines'),
  valScanlines: document.getElementById('valScanlines'),
  paramChroma: document.getElementById('paramChroma'),
  valChroma: document.getElementById('valChroma'),
  paramCrtCurvature: document.getElementById('paramCrtCurvature'),
  
  btnDownloadImage: document.getElementById('btnDownloadImage'),
  btnRecordVideo: document.getElementById('btnRecordVideo'),
  progressContainer: document.getElementById('progressContainer'),
  progressStatus: document.getElementById('progressStatus'),
  progressTime: document.getElementById('progressTime'),
  progressBarFill: document.getElementById('progressBarFill'),
  
  outputCanvas: document.getElementById('outputCanvas'),
  sourceVideo: document.getElementById('sourceVideo'),
  crtMonitor: document.getElementById('crtMonitor'),
  crtGlass: document.getElementById('crtGlass'),
  
  // 底部控制
  btnPlayPause: document.getElementById('btnPlayPause'),
  videoTimeline: document.getElementById('videoTimeline'),
  timeCurrent: document.getElementById('timeCurrent'),
  timeTotal: document.getElementById('timeTotal'),
  btnToggleCompare: document.getElementById('btnToggleCompare'),
  
  // HUD 資訊
  hudInputRes: document.getElementById('hudInputRes'),
  hudGridSize: document.getElementById('hudGridSize'),
  hudFps: document.getElementById('hudFps'),
  hudMode: document.getElementById('hudMode')
};

// 建立離屏雙緩衝畫布 (小畫布，用於處理像素級運算)
const offscreenCanvas = document.createElement('canvas');
const offscreenCtx = offscreenCanvas.getContext('2d');
const mainCtx = DOM.outputCanvas.getContext('2d');

// 實例化錄製器
const recorder = new CanvasRecorder(DOM.outputCanvas);

// --- 初始化程序 ---
function init() {
  bindEvents();
  preloadPresets();
  setupInitialState();
  
  // 啟動渲染迴圈
  requestAnimationFrame(renderLoop);
}

// 預載入預設場景圖片
function preloadPresets() {
  const presets = {
    forest: 'samples/fantasy_forest.png',
    sky: 'samples/sky_sanctuary.png',
    fairy: 'samples/forest_fairy.png'
  };

  for (const [key, path] of Object.entries(presets)) {
    const img = new Image();
    img.src = path;
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      state.loadedImages[key] = img;
      // 如果載入完的是預設的 forest，立即設定為活躍媒體
      if (key === 'forest' && state.activeSourceType === 'preset' && state.presetName === 'forest') {
        setSourceMedia(img);
      }
    };
  }
}

// 設定初始 UI 數值
function setupInitialState() {
  updateMonitorAspectRatio();
  toggleUISections();
}

// --- 事件處理與綁定 ---
function bindEvents() {
  // 1. 上傳區域拖放與點擊事件
  DOM.dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    DOM.dropZone.classList.add('dragover');
  });
  
  DOM.dropZone.addEventListener('dragleave', () => {
    DOM.dropZone.classList.remove('dragover');
  });
  
  DOM.dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    DOM.dropZone.classList.remove('dragover');
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleUploadedFile(files[0]);
    }
  });

  DOM.fileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
      handleUploadedFile(e.target.files[0]);
    }
  });

  // 2. 預設按鈕點擊
  DOM.presetBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      DOM.presetBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      
      const preset = btn.dataset.preset;
      state.activeSourceType = 'preset';
      state.presetName = preset;
      state.isPlaying = true;
      
      // 暫停原來的影片播放
      DOM.sourceVideo.pause();
      
      const img = state.loadedImages[preset];
      if (img) {
        setSourceMedia(img);
      }
      
      DOM.hudMode.textContent = 'PRESET: ' + preset.toUpperCase();
      DOM.btnPlayPause.textContent = '⏸';
      toggleUISections();
    });
  });

  // 3. 畫布比例按鈕
  DOM.aspectBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      DOM.aspectBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      
      state.aspectRatio = btn.dataset.aspect;
      updateMonitorAspectRatio();
    });
  });

  // 4. 控制滑桿與選單數值變更
  DOM.paramResolution.addEventListener('input', (e) => {
    state.resolution = parseInt(e.target.value);
    DOM.valResolution.textContent = `${state.resolution} px`;
  });

  DOM.paramPalette.addEventListener('change', (e) => {
    state.params.palette = e.target.value;
  });

  DOM.paramDither.addEventListener('change', (e) => {
    state.params.dither = e.target.value;
    toggleUISections();
  });

  DOM.paramDitherSpread.addEventListener('input', (e) => {
    state.params.ditherSpread = parseFloat(e.target.value);
    DOM.valDitherSpread.textContent = state.params.ditherSpread.toFixed(1);
  });

  DOM.paramOutline.addEventListener('change', (e) => {
    state.params.outline = e.target.checked;
    toggleUISections();
  });

  DOM.paramOutlineThreshold.addEventListener('input', (e) => {
    state.params.outlineThreshold = parseInt(e.target.value);
    DOM.valOutlineThreshold.textContent = state.params.outlineThreshold;
  });

  // 影像參數
  DOM.paramBrightness.addEventListener('input', (e) => {
    state.params.brightness = parseInt(e.target.value);
    DOM.valBrightness.textContent = `${state.params.brightness}%`;
  });
  DOM.paramContrast.addEventListener('input', (e) => {
    state.params.contrast = parseInt(e.target.value);
    DOM.valContrast.textContent = `${state.params.contrast}%`;
  });
  DOM.paramSaturation.addEventListener('input', (e) => {
    state.params.saturation = parseInt(e.target.value);
    DOM.valSaturation.textContent = `${state.params.saturation}%`;
  });

  // 氣氛 FX 事件綁定
  DOM.paramWeather.addEventListener('change', (e) => {
    state.params.weather = e.target.value;
    toggleUISections();
  });
  DOM.paramParticleDensity.addEventListener('input', (e) => {
    state.params.particleDensity = parseInt(e.target.value);
    DOM.valParticleDensity.textContent = state.params.particleDensity;
  });
  DOM.paramParticleSpeed.addEventListener('input', (e) => {
    state.params.particleSpeed = parseFloat(e.target.value);
    DOM.valParticleSpeed.textContent = `${state.params.particleSpeed.toFixed(1)}x`;
  });
  DOM.paramParticleSize.addEventListener('input', (e) => {
    state.params.particleSize = parseInt(e.target.value);
    DOM.valParticleSize.textContent = `${state.params.particleSize} px`;
  });
  DOM.paramEtherealGlow.addEventListener('input', (e) => {
    state.params.etherealGlow = parseInt(e.target.value);
    DOM.valEtherealGlow.textContent = `${state.params.etherealGlow}%`;
  });

  DOM.paramNeonFlicker.addEventListener('change', (e) => {
    state.params.neonFlicker = e.target.checked;
  });

  DOM.paramScanlines.addEventListener('input', (e) => {
    state.params.scanlines = parseInt(e.target.value);
    DOM.valScanlines.textContent = `${state.params.scanlines}%`;
  });

  DOM.paramChroma.addEventListener('input', (e) => {
    state.params.chroma = parseFloat(e.target.value);
    DOM.valChroma.textContent = `${state.params.chroma.toFixed(1)} px`;
  });

  DOM.paramCrtCurvature.addEventListener('change', (e) => {
    state.params.crtCurvature = e.target.checked;
    if (state.params.crtCurvature) {
      DOM.crtMonitor.classList.add('curved');
    } else {
      DOM.crtMonitor.classList.remove('curved');
    }
  });

  // 5. 播放控制按鈕
  DOM.btnPlayPause.addEventListener('click', () => {
    if (state.activeSourceType === 'video') {
      if (DOM.sourceVideo.paused) {
        DOM.sourceVideo.play();
        state.isPlaying = true;
        DOM.btnPlayPause.textContent = '⏸';
      } else {
        DOM.sourceVideo.pause();
        state.isPlaying = false;
        DOM.btnPlayPause.textContent = '▶';
      }
    } else {
      // 靜態圖：暫停粒子動畫
      state.isPlaying = !state.isPlaying;
      DOM.btnPlayPause.textContent = state.isPlaying ? '⏸' : '▶';
    }
  });

  // 影片進度條拖動
  DOM.videoTimeline.addEventListener('input', (e) => {
    if (state.activeSourceType === 'video') {
      const targetTime = (e.target.value / 100) * DOM.sourceVideo.duration;
      DOM.sourceVideo.currentTime = targetTime;
    }
  });

  // 對比原始圖按鈕
  DOM.btnToggleCompare.addEventListener('mousedown', () => {
    state.isComparing = true;
    DOM.btnToggleCompare.classList.add('active');
  });
  
  DOM.btnToggleCompare.addEventListener('mouseup', () => {
    state.isComparing = false;
    DOM.btnToggleCompare.classList.remove('active');
  });

  DOM.btnToggleCompare.addEventListener('mouseleave', () => {
    state.isComparing = false;
    DOM.btnToggleCompare.classList.remove('active');
  });

  // 6. 匯出動作
  DOM.btnDownloadImage.addEventListener('click', downloadStaticPNG);
  DOM.btnRecordVideo.addEventListener('click', startRecordingLoop);
}

// 根據參數控制部分 UI 群組折疊
function toggleUISections() {
  DOM.ditherSpreadGroup.style.display = state.params.dither !== 'none' ? 'block' : 'none';
  DOM.outlineOptionsGroup.style.display = state.params.outline ? 'block' : 'none';
  
  // 控制粒子自訂參數展開
  const showParticles = state.params.weather !== 'none';
  DOM.particleDensityGroup.style.display = showParticles ? 'block' : 'none';
  DOM.particleSpeedGroup.style.display = showParticles ? 'block' : 'none';
  DOM.particleSizeGroup.style.display = showParticles ? 'block' : 'none';
}

// 處理使用者拖入或點選的檔案
function handleUploadedFile(file) {
  const url = URL.createObjectURL(file);
  
  if (file.type.startsWith('image/')) {
    state.activeSourceType = 'image';
    state.isPlaying = true;
    DOM.sourceVideo.pause();
    
    const img = new Image();
    img.src = url;
    img.onload = () => {
      state.loadedImages['uploaded'] = img;
      setSourceMedia(img);
      DOM.hudMode.textContent = 'IMAGE: ' + file.name.substring(0, 10).toUpperCase();
      DOM.btnPlayPause.textContent = '⏸';
      
      // 取消所有 preset 的 active
      DOM.presetBtns.forEach(b => b.classList.remove('active'));
    };
  } else if (file.type.startsWith('video/') || file.name.endsWith('.mov') || file.name.endsWith('.MOV')) {
    state.activeSourceType = 'video';
    state.isPlaying = true;
    
    // 設定 iOS 播放屬性，確保靜音與行內播放
    DOM.sourceVideo.setAttribute('playsinline', '');
    DOM.sourceVideo.setAttribute('webkit-playsinline', '');
    DOM.sourceVideo.muted = true;
    DOM.sourceVideo.loop = true;
    
    DOM.sourceVideo.src = url;
    DOM.sourceVideo.load();
    DOM.sourceVideo.play().then(() => {
      setSourceMedia(DOM.sourceVideo);
      DOM.hudMode.textContent = 'VIDEO: ' + file.name.substring(0, 10).toUpperCase();
      DOM.btnPlayPause.textContent = '⏸';
      
      DOM.presetBtns.forEach(b => b.classList.remove('active'));
    }).catch(e => {
      alert('無法播放該影片檔案，請檢查格式是否支援！');
      console.error(e);
    });
  }
}

// 設定當前的媒體源並同步更新 HUD 解析度
function setSourceMedia(element) {
  state.activeMediaElement = element;
  
  if (element instanceof HTMLImageElement) {
    DOM.hudInputRes.textContent = `${element.naturalWidth}x${element.naturalHeight}`;
    DOM.videoTimeline.disabled = true;
    DOM.timeCurrent.textContent = '0:00';
    DOM.timeTotal.textContent = '0:00';
  } else if (element instanceof HTMLVideoElement) {
    DOM.hudInputRes.textContent = `${element.videoWidth}x${element.videoHeight}`;
    DOM.videoTimeline.disabled = false;
  }
  
  updateMonitorAspectRatio();
}

// 根據 aspect ratio 的設定更新監視器的 css 尺寸
function updateMonitorAspectRatio() {
  DOM.crtMonitor.className = 'crt-monitor curved';
  
  if (state.aspectRatio === '9-16') {
    DOM.crtMonitor.classList.add('ratio-9-16');
  } else if (state.aspectRatio === '1-1') {
    DOM.crtMonitor.classList.add('ratio-1-1');
  } else if (state.aspectRatio === 'original') {
    DOM.crtMonitor.classList.add('ratio-original');
  }
}

// --- 渲染與影像運算迴圈 ---
function renderLoop(timestamp) {
  // 1. 計算 FPS HUD
  if (!state.lastFpsUpdate) {
    state.lastFpsUpdate = timestamp;
  }
  state.fpsFrameCount++;
  if (timestamp - state.lastFpsUpdate >= 1000) {
    state.fps = Math.round((state.fpsFrameCount * 1000) / (timestamp - state.lastFpsUpdate));
    DOM.hudFps.textContent = state.fps;
    state.fpsFrameCount = 0;
    state.lastFpsUpdate = timestamp;
  }

  // 2. 如果影片播放中，更新進度條與時間顯示
  if (state.activeSourceType === 'video' && state.activeMediaElement) {
    const video = DOM.sourceVideo;
    if (!video.paused && !video.seeking) {
      const progress = (video.currentTime / video.duration) * 100;
      DOM.videoTimeline.value = progress || 0;
      DOM.timeCurrent.textContent = formatTime(video.currentTime);
      DOM.timeTotal.textContent = formatTime(video.duration);
    }
  }

  // 3. 核心 Canvas 渲染程序
  if (state.activeMediaElement) {
    drawFrame();
  }

  // 4. 動態推進 frameCount
  if (state.isPlaying) {
    state.frameCount++;
  }

  requestAnimationFrame(renderLoop);
}

// 格式化時間 (秒 -> 分:秒)
function formatTime(seconds) {
  if (isNaN(seconds)) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

// 繪製單個畫面的流程
function drawFrame() {
  const media = state.activeMediaElement;
  
  // A. 獲取媒體原始尺寸與繪製比例
  let mediaW = 0;
  let mediaH = 0;
  if (media instanceof HTMLImageElement) {
    mediaW = media.naturalWidth;
    mediaH = media.naturalHeight;
  } else if (media instanceof HTMLVideoElement) {
    mediaW = media.videoWidth;
    mediaH = media.videoHeight;
  }
  
  if (mediaW === 0 || mediaH === 0) return;

  // 計算實際寬高比 (Aspect Ratio)
  let ratio = mediaW / mediaH;
  if (state.aspectRatio === '9-16') {
    ratio = 9 / 16;
  } else if (state.aspectRatio === '1-1') {
    ratio = 1 / 1;
  }

  // B. 計算小畫布尺寸 (像素顆粒度)
  const offscreenW = state.resolution;
  const offscreenH = Math.round(offscreenW / ratio);
  
  if (offscreenCanvas.width !== offscreenW || offscreenCanvas.height !== offscreenH) {
    offscreenCanvas.width = offscreenW;
    offscreenCanvas.height = offscreenH;
    weatherSystem.resize(offscreenW, offscreenH);
    DOM.hudGridSize.textContent = `${offscreenW}x${offscreenH}`;
  }

  // C. 計算輸出高畫質畫布的尺寸 (顯示用的真實畫布)
  const targetW = 720;
  const targetH = Math.round(targetW / ratio);
  if (DOM.outputCanvas.width !== targetW || DOM.outputCanvas.height !== targetH) {
    DOM.outputCanvas.width = targetW;
    DOM.outputCanvas.height = targetH;
    
    // 如果是 original，因為比例不同，需要動態微調 monitor 的外框 aspect-ratio 樣式
    if (state.aspectRatio === 'original') {
      DOM.crtMonitor.style.aspectRatio = `${targetW}/${targetH}`;
    } else {
      DOM.crtMonitor.style.aspectRatio = '';
    }
  }

  // --- 開始離屏小畫布像素運算 ---
  // 1. 清理離屏畫布
  offscreenCtx.fillStyle = '#000000';
  offscreenCtx.fillRect(0, 0, offscreenW, offscreenH);

  // 2. 居中裁切並繪製媒體到離屏畫布 (類似 background-size: cover 效果)
  let sx = 0, sy = 0, sWidth = mediaW, sHeight = mediaH;
  const mediaRatio = mediaW / mediaH;
  if (mediaRatio > ratio) {
    sWidth = mediaH * ratio;
    sx = (mediaW - sWidth) / 2;
  } else if (mediaRatio < ratio) {
    sHeight = mediaW / ratio;
    sy = (mediaH - sHeight) / 2;
  }

  offscreenCtx.drawImage(media, sx, sy, sWidth, sHeight, 0, 0, offscreenW, offscreenH);

  // 3. 如果處於比較模式，直接將離屏原圖拉大繪製到大畫布上，跳過所有濾鏡
  if (state.isComparing) {
    mainCtx.imageSmoothingEnabled = false;
    mainCtx.drawImage(offscreenCanvas, 0, 0, targetW, targetH);
    return;
  }

  // 4. 動態更新色盤 (如果啟用魔力光影律動)
  updateLightPulse(state.params.neonFlicker, state.frameCount, state.params.palette);

  // 5. 讀取小畫布的 ImageData
  const imgData = offscreenCtx.getImageData(0, 0, offscreenW, offscreenH);

  // 6. 套用像素化、對齊色盤、抖動與描邊運算
  processPixelArt(imgData, state.params);

  // 7. 套用像素級別的 RGB 色差模糊
  if (state.params.chroma > 0) {
    applyChromaticAberration(imgData, state.params.chroma);
  }

  // 8. 寫回離屏小畫布
  offscreenCtx.putImageData(imgData, 0, 0);

  // 9. 繪製像素化的天氣粒子 (在離屏小畫布上，確保粒子與自訂參數結合)
  if (state.params.weather !== 'none') {
    weatherSystem.updateAndDraw(offscreenCtx, state.params.weather, state.frameCount, state.params);
  }

  // --- 大畫布渲染與後製 ---
  // 10. 清理大畫布
  mainCtx.fillStyle = '#000000';
  mainCtx.fillRect(0, 0, targetW, targetH);

  // 11. 將像素化後的離屏畫布 **無平滑插值 (Nearest Neighbor)** 放大到大畫布
  mainCtx.imageSmoothingEnabled = false;
  mainCtx.drawImage(offscreenCanvas, 0, 0, targetW, targetH);

  // 12. 繪製精細的 CRT 後製掃描線與暗角 (在放大後的大畫布上)
  if (state.params.scanlines > 0) {
    drawCRTPostEffects(mainCtx, targetW, targetH, state.params.scanlines);
  }

  // 13. 套用精靈柔光 (Ethereal Glow) 疊加效果
  if (state.params.etherealGlow > 0) {
    mainCtx.save();
    mainCtx.globalCompositeOperation = 'screen';
    // 利用極佳的硬體加速濾鏡將當前渲染畫布模糊疊加
    mainCtx.globalAlpha = (state.params.etherealGlow / 100) * 0.45;
    mainCtx.filter = 'blur(8px)';
    mainCtx.drawImage(DOM.outputCanvas, 0, 0);
    mainCtx.restore();
  }
}

// --- 靜態圖匯出 (PNG) ---
function downloadStaticPNG() {
  if (!state.activeMediaElement) return;
  
  const url = DOM.outputCanvas.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = url;
  a.download = `pixelethereal_${Date.now()}.png`;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => document.body.removeChild(a), 100);
}

// --- 影片匯出 (錄製 canvas stream) ---
function startRecordingLoop() {
  if (state.isRecording) {
    recorder.stop();
    return;
  }

  const durationRadio = document.querySelector('input[name="videoLength"]:checked');
  const duration = durationRadio ? parseInt(durationRadio.value) : 10;

  state.isRecording = true;
  DOM.btnRecordVideo.textContent = '🛑 停止錄製並產生';
  DOM.btnRecordVideo.classList.add('recording');
  DOM.progressContainer.style.display = 'block';
  DOM.progressBarFill.style.width = '0%';
  DOM.progressStatus.textContent = '準備錄製中...';
  DOM.progressTime.textContent = `0.0s / ${duration}.0s`;

  if (state.activeSourceType === 'video') {
    DOM.sourceVideo.currentTime = 0;
    DOM.sourceVideo.play();
    state.isPlaying = true;
    DOM.btnPlayPause.textContent = '⏸';
  }

  recorder.start(
    duration,
    (percent, elapsedSec) => {
      DOM.progressBarFill.style.width = `${percent}%`;
      DOM.progressStatus.textContent = `正在錄製像素畫格... (${Math.round(percent)}%)`;
      DOM.progressTime.textContent = `${elapsedSec}s / ${duration}.0s`;
    },
    () => {
      state.isRecording = false;
      DOM.btnRecordVideo.textContent = '📹 開始錄製與匯出影片 (WebM/MP4)';
      DOM.btnRecordVideo.classList.remove('recording');
      DOM.progressContainer.style.display = 'none';
      
      if (state.activeSourceType === 'video') {
        DOM.sourceVideo.pause();
        state.isPlaying = false;
        DOM.btnPlayPause.textContent = '▶';
      }
    }
  );
}

// 頁頁載入完成後自動啟動
window.addEventListener('DOMContentLoaded', init);
