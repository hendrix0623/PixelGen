/* ==========================================================================
   EFFECTS.JS - 粒子天氣系統、色盤霓虹閃爍、RGB 色差後製
   ========================================================================== */

import { PALETTES } from './pixelator.js';

// 1. 天氣粒子系統狀態
class ParticleSystem {
  constructor() {
    this.particles = [];
    this.width = 0;
    this.height = 0;
  }

  // 重置 / 初始化尺寸
  resize(w, h) {
    this.width = w;
    this.height = h;
    // 縮放時清理粒子重新生成
    this.particles = [];
  }

  // 更新與繪製粒子 (在小解析度畫布上繪製，確保像素顆粒感)
  updateAndDraw(ctx, type, frameCount) {
    if (type === 'none') {
      this.particles = [];
      return;
    }

    const maxParticles = type === 'rain-heavy' ? 80 : 35;
    
    // 補足粒子數量
    while (this.particles.length < maxParticles) {
      this.particles.push(this.createParticle(type));
    }

    ctx.fillStyle = type.startsWith('rain') ? 'rgba(0, 240, 255, 0.4)' : 'rgba(255, 255, 255, 0.75)';

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      
      // 更新位置
      p.x += p.vx;
      p.y += p.vy;

      // 繪製粒子 (像素級，尺寸均為 1px)
      if (type.startsWith('rain')) {
        // 下雨繪製為斜斜的線條段 (2-3像素長)
        ctx.strokeStyle = `rgba(0, 240, 255, ${p.alpha})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.5, p.y - p.vy * 0.5);
        ctx.stroke();
      } else {
        // 下雪繪製為點 (左右搖擺)
        const sway = Math.sin(frameCount * 0.05 + p.swayOffset) * 0.2;
        p.x += sway;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
      }

      // 檢查邊界，回收粒子
      if (p.y > this.height || p.x < -5 || p.x > this.width + 5) {
        this.particles[i] = this.createParticle(type);
      }
    }
  }

  // 建立單個粒子
  createParticle(type) {
    const isHeavy = type === 'rain-heavy';
    if (type.startsWith('rain')) {
      return {
        x: Math.random() * (this.width + 10) - 5,
        y: -5,
        vx: -1.0 - Math.random() * 0.8, // 往左下傾斜
        vy: isHeavy ? (4.0 + Math.random() * 2) : (2.5 + Math.random() * 1.2), // 落下速度
        alpha: 0.3 + Math.random() * 0.5
      };
    } else {
      // 雪花
      return {
        x: Math.random() * this.width,
        y: -2,
        vx: (Math.random() - 0.5) * 0.2,
        vy: 0.4 + Math.random() * 0.6,
        swayOffset: Math.random() * 100
      };
    }
  }
}

// 實例化粒子系統
export const weatherSystem = new ParticleSystem();

// 2. 霓虹燈光閃爍 (脈衝) 效果
// 備份原始 Cyberpunk 霓虹色，以進行動態修改
const originalCyberColors = {
  cyan: [...PALETTES.cyberpunk[1]],
  magenta: [...PALETTES.cyberpunk[2]],
  orange: [...PALETTES.cyberpunk[3]]
};

export function updateNeonFlicker(enabled, frameCount) {
  if (!enabled) {
    // 恢復原色
    PALETTES.cyberpunk[1] = [...originalCyberColors.cyan];
    PALETTES.cyberpunk[2] = [...originalCyberColors.magenta];
    PALETTES.cyberpunk[3] = [...originalCyberColors.orange];
    return;
  }

  const time = frameCount;

  // 1. 青色慢速呼吸
  const cyanFactor = 0.85 + 0.15 * Math.sin(time * 0.04);
  PALETTES.cyberpunk[1] = [
    Math.round(originalCyberColors.cyan[0] * cyanFactor),
    Math.round(originalCyberColors.cyan[1] * cyanFactor),
    Math.round(originalCyberColors.cyan[2] * cyanFactor)
  ];

  // 2. 粉紅色隨機快速顫抖 (模擬霓虹燈壞掉的感覺)
  let magentaFactor = 0.9 + 0.1 * Math.sin(time * 0.2);
  if (Math.random() < 0.03) {
    magentaFactor = 0.3; // 突發性變暗
  } else if (Math.random() < 0.01) {
    magentaFactor = 1.3; // 突發性過載變亮
  }
  PALETTES.cyberpunk[2] = [
    Math.round(originalCyberColors.magenta[0] * magentaFactor),
    Math.round(originalCyberColors.magenta[1] * magentaFactor),
    Math.round(originalCyberColors.magenta[2] * magentaFactor)
  ];

  // 3. 橘色間歇性閃動
  const orangeFactor = 0.8 + 0.2 * Math.sin(time * 0.08);
  PALETTES.cyberpunk[3] = [
    Math.round(originalCyberColors.orange[0] * orangeFactor),
    Math.round(originalCyberColors.orange[1] * orangeFactor),
    Math.round(originalCyberColors.orange[2] * orangeFactor)
  ];
}

// 3. 色差 (RGB Chromatic Aberration Shift)
// 直接對小畫布的 ImageData 進行 R, G, B 軌道平移
export function applyChromaticAberration(imageData, shiftAmount) {
  if (shiftAmount <= 0) return;

  const data = imageData.data;
  const width = imageData.width;
  const height = imageData.height;
  
  // 建立唯讀複製品
  const src = new Uint8ClampedArray(data);
  const shift = Math.max(1, Math.round(shiftAmount));

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;

      // 紅色通道向左偏移
      const rX = Math.max(0, x - shift);
      const rIdx = (y * width + rX) * 4;
      data[idx] = src[rIdx]; // 紅色通道

      // 藍色通道向右偏移
      const bX = Math.min(width - 1, x + shift);
      const bIdx = (y * width + bX) * 4;
      data[idx + 2] = src[bIdx + 2]; // 藍色通道

      // 綠色通道保持原位
    }
  }
}

// 4. CRT 掃描線與暗角 (Vignette) 繪製
// 在縮放後的「最終畫布」上繪製，以求得到細緻的螢幕網線效果
export function drawCRTPostEffects(ctx, width, height, scanlineOpacity) {
  if (scanlineOpacity <= 0) return;

  // 1. 繪製精細掃描線 (橫條)
  const lineSpacing = 3; // 每 3 像素一條
  const alpha = scanlineOpacity / 100 * 0.15; // 限制最大遮罩感
  ctx.fillStyle = `rgba(0, 0, 0, ${alpha})`;
  for (let y = 0; y < height; y += lineSpacing) {
    ctx.fillRect(0, y, width, 1);
  }

  // 2. 繪製螢幕四角暗角 (Vignette) 以增強映像管包覆感
  const gradient = ctx.createRadialGradient(
    width / 2, height / 2, Math.min(width, height) * 0.4, // 內圈半徑
    width / 2, height / 2, Math.max(width, height) * 0.7  // 外圈半徑
  );
  gradient.addColorStop(0, 'rgba(0, 0, 0, 0)');
  gradient.addColorStop(0.5, 'rgba(0, 0, 0, 0.05)');
  gradient.addColorStop(1, 'rgba(0, 0, 0, 0.55)');

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
}
