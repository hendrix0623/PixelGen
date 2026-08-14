/* ==========================================================================
   EFFECTS.JS - 粒子天氣系統、色盤光影律動、RGB 色差後製
   ========================================================================== */

import { PALETTES } from './pixelator.js';

// 1. 天氣與奇幻粒子系統狀態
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
  updateAndDraw(ctx, type, frameCount, params) {
    if (type === 'none') {
      this.particles = [];
      return;
    }

    // 讀取自訂參數
    const density = (params && params.particleDensity) !== undefined ? params.particleDensity : 35;
    const speed = (params && params.particleSpeed) !== undefined ? params.particleSpeed : 1.0;
    const sizeMultiplier = (params && params.particleSize) !== undefined ? params.particleSize : 1.0;

    // 依據類型調整最大粒子數
    let maxParticles = density;
    if (type === 'rain-heavy') maxParticles = Math.round(density * 1.8);
    if (type === 'light-beams') maxParticles = Math.min(5, Math.ceil(density / 15)); // 光芒只需要幾條即可

    // 補足或修剪粒子數量
    while (this.particles.length < maxParticles) {
      this.particles.push(this.createParticle(type));
    }
    if (this.particles.length > maxParticles) {
      this.particles.length = maxParticles;
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      
      // 1. 更新位置與邏輯
      if (type.startsWith('rain')) {
        p.x += p.vx * speed;
        p.y += p.vy * speed;
      } else if (type === 'snow') {
        const sway = Math.sin(frameCount * 0.05 + p.swayOffset) * 0.2 * speed;
        p.x += p.vx * speed + sway;
        p.y += p.vy * speed;
      } else if (type === 'fireflies') {
        // 螢火蟲隨機漫步
        p.x += p.vx * speed + Math.sin(frameCount * 0.02 + p.swayOffset) * 0.1 * speed;
        p.y += p.vy * speed + Math.cos(frameCount * 0.02 + p.swayOffset) * 0.1 * speed;
        
        // 亮度呼吸
        p.alpha += p.alphaSpeed;
        if (p.alpha > 1.0) {
          p.alpha = 1.0;
          p.alphaSpeed = -p.alphaSpeed;
        } else if (p.alpha < 0.1) {
          p.alpha = 0.1;
          p.alphaSpeed = -p.alphaSpeed;
        }
      } else if (type === 'sakura') {
        // 櫻花瓣緩慢飄落與左右搖擺
        const sway = Math.sin(frameCount * 0.03 + p.swayOffset) * 0.25 * speed;
        p.x += p.vx * speed + sway;
        p.y += p.vy * speed;
      } else if (type === 'leaves') {
        // 綠葉搖擺落下
        const sway = Math.sin(frameCount * 0.015 + p.swayOffset) * 0.3 * speed;
        p.x += p.vx * speed + sway;
        p.y += p.vy * speed;
      } else if (type === 'light-beams') {
        // 光芒不移動，只在原處緩慢呼吸閃爍
        p.alpha += p.alphaSpeed;
        if (p.alpha > 0.8 || p.alpha < 0.2) {
          p.alphaSpeed = -p.alphaSpeed;
        }
      }

      // 2. 繪製粒子
      if (type.startsWith('rain')) {
        ctx.strokeStyle = `rgba(103, 232, 249, ${p.alpha})`; // 冰晶藍雨絲
        ctx.lineWidth = Math.max(1, Math.round(1 * sizeMultiplier));
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.5 * sizeMultiplier, p.y - p.vy * 0.5 * sizeMultiplier);
        ctx.stroke();
      } else if (type === 'snow') {
        ctx.fillStyle = `rgba(255, 255, 255, ${p.alpha})`;
        const sz = Math.max(1, Math.round(1 * sizeMultiplier));
        ctx.fillRect(Math.round(p.x), Math.round(p.y), sz, sz);
      } else if (type === 'fireflies') {
        // 螢火蟲：溫暖金黃微光
        ctx.fillStyle = `rgba(253, 224, 71, ${p.alpha})`;
        const sz = Math.max(1, Math.round(p.size * sizeMultiplier));
        ctx.fillRect(Math.round(p.x), Math.round(p.y), sz, sz);
      } else if (type === 'sakura') {
        // 櫻花瓣：粉嫩櫻粉色
        ctx.fillStyle = `rgba(244, 114, 182, ${p.alpha})`;
        const w = Math.max(1, Math.round(2 * sizeMultiplier));
        const h = Math.max(1, Math.round(1.5 * sizeMultiplier));
        ctx.fillRect(Math.round(p.x), Math.round(p.y), w, h);
      } else if (type === 'leaves') {
        // 綠葉 / 落葉：翠綠與淡橘交織
        ctx.fillStyle = p.color === 'green' 
          ? `rgba(52, 211, 153, ${p.alpha})` 
          : `rgba(253, 186, 116, ${p.alpha})`;
        const w = Math.max(1, Math.round(2.5 * sizeMultiplier));
        const h = Math.max(1, Math.round(2.5 * sizeMultiplier));
        ctx.fillRect(Math.round(p.x), Math.round(p.y), w, h);
      } else if (type === 'light-beams') {
        // 晨曦光芒：超大斜向半透明光束 (疊加模式)
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.strokeStyle = `rgba(254, 243, 199, ${p.alpha * (0.03 + 0.02 * Math.sin(frameCount * 0.01 + p.swayOffset))})`;
        ctx.lineWidth = Math.max(4, Math.round(p.width * sizeMultiplier));
        ctx.beginPath();
        ctx.moveTo(p.x, -50);
        ctx.lineTo(p.x - p.length * 0.5, this.height + 50);
        ctx.stroke();
        ctx.restore();
      }

      // 3. 檢查邊界，回收粒子
      let outOfBounds = false;
      if (type === 'light-beams') {
        // 光芒如果長度或寬度異常則回收 (通常保持不變)
        outOfBounds = false;
      } else if (type === 'fireflies') {
        // 螢火蟲可能飄出四壁
        outOfBounds = p.y > this.height + 5 || p.y < -5 || p.x > this.width + 5 || p.x < -5;
      } else {
        // 雨、雪、落葉、櫻花：往下落出底界，或左右出界
        outOfBounds = p.y > this.height + 5 || p.x < -10 || p.x > this.width + 10;
      }

      if (outOfBounds) {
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
    } else if (type === 'snow') {
      return {
        x: Math.random() * this.width,
        y: -2,
        vx: (Math.random() - 0.5) * 0.2,
        vy: 0.4 + Math.random() * 0.6,
        swayOffset: Math.random() * 100,
        alpha: 0.5 + Math.random() * 0.4
      };
    } else if (type === 'fireflies') {
      // 螢火蟲：在畫布任意地方誕生，慢速漂浮
      return {
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        vx: (Math.random() - 0.5) * 0.25,
        vy: (Math.random() - 0.6) * 0.2,
        alpha: 0.2 + Math.random() * 0.7,
        alphaSpeed: (0.01 + Math.random() * 0.015) * (Math.random() > 0.5 ? 1 : -1),
        swayOffset: Math.random() * 100,
        size: 1.0 + Math.random() * 1.5
      };
    } else if (type === 'sakura') {
      // 櫻花瓣：從頂部往下緩慢滑行
      return {
        x: Math.random() * (this.width + 10) - 5,
        y: -5 - Math.random() * 10,
        vx: -0.3 - Math.random() * 0.4, // 微向左飄
        vy: 0.4 + Math.random() * 0.5,
        swayOffset: Math.random() * 100,
        alpha: 0.5 + Math.random() * 0.5
      };
    } else if (type === 'leaves') {
      // 綠葉/落葉：顏色有綠色或淺橘褐色
      return {
        x: Math.random() * (this.width + 10) - 5,
        y: -5 - Math.random() * 10,
        vx: -0.1 - Math.random() * 0.3,
        vy: 0.3 + Math.random() * 0.4,
        color: Math.random() > 0.4 ? 'green' : 'orange',
        swayOffset: Math.random() * 100,
        alpha: 0.4 + Math.random() * 0.5
      };
    } else if (type === 'light-beams') {
      // 晨曦光束：大光暈
      return {
        x: Math.random() * this.width,
        y: 0,
        vx: 0,
        vy: 0,
        width: 12 + Math.random() * 20,
        length: this.width * 0.8 + Math.random() * this.width * 0.4,
        alpha: 0.3 + Math.random() * 0.5,
        alphaSpeed: 0.002 + Math.random() * 0.003,
        swayOffset: Math.random() * 100
      };
    }
    return {};
  }
}

// 實例化粒子系統
export const weatherSystem = new ParticleSystem();

// 2. 魔力光影律動 (Ethereal Light Pulse) 效果
// 儲存原始色盤資料，以便動態還原與呼吸律動
const originalPaletteColors = {};

export function updateLightPulse(enabled, frameCount, paletteName) {
  // 1. 如果尚未備份此色盤，進行深拷貝備份
  if (!originalPaletteColors[paletteName] && PALETTES[paletteName]) {
    originalPaletteColors[paletteName] = PALETTES[paletteName].map(color => [...color]);
  }

  // 2. 如果停用，恢復原始色盤
  if (!enabled) {
    if (originalPaletteColors[paletteName]) {
      const orig = originalPaletteColors[paletteName];
      for (let i = 0; i < orig.length; i++) {
        if (PALETTES[paletteName][i]) {
          PALETTES[paletteName][i] = [...orig[i]];
        }
      }
    }
    return;
  }

  const time = frameCount;
  const orig = originalPaletteColors[paletteName];
  if (!orig) return;

  // 對色盤中第 1, 2, 3 項（通常是明亮的特色點綴色）進行微光起伏呼吸
  // 1. 第一輔色 (如:薄荷綠/粉紅/青色) 慢速呼吸
  if (orig[1]) {
    const factor1 = 0.85 + 0.15 * Math.sin(time * 0.03);
    PALETTES[paletteName][1] = orig[1].map(c => Math.min(255, Math.max(0, Math.round(c * factor1))));
  }

  // 2. 第二輔色 (如:翡翠綠/紫色/洋紅) 中速起伏
  if (orig[2]) {
    const factor2 = 0.88 + 0.12 * Math.cos(time * 0.04);
    PALETTES[paletteName][2] = orig[2].map(c => Math.min(255, Math.max(0, Math.round(c * factor2))));
  }

  // 3. 第三輔色 (如:金黃/橘色) 閃動起伏
  if (orig[3]) {
    const factor3 = 0.85 + 0.15 * Math.sin(time * 0.06 + Math.sin(time * 0.1) * 0.25);
    PALETTES[paletteName][3] = orig[3].map(c => Math.min(255, Math.max(0, Math.round(c * factor3))));
  }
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
  gradient.addColorStop(1, 'rgba(0, 0, 0, 0.45)');

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
}
