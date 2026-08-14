/* ==========================================================================
   PIXELATOR.JS - 像素化、色盤對齊、抖動與描邊核心引擎
   ========================================================================== */

// 1. 復古色盤定義 (RGB 陣列)
export const PALETTES = {
  // 精靈之森色盤
  elvenForest: [
    [8, 30, 24],       // 深幽林底
    [16, 185, 129],    // 翡翠綠
    [52, 211, 153],    // 薄荷翠
    [253, 224, 71],    // 魔法晨露金
    [209, 250, 229],   // 晨光淡綠
    [120, 113, 108],   // 樹皮古褐
    [28, 58, 48],      // 幽綠林蔭
    [255, 255, 255]    // 純白微光
  ],

  // 夢幻仙境色盤
  fairyLand: [
    [46, 16, 101],     // 深夜粉紫
    [244, 114, 182],   // 櫻花粉
    [192, 132, 252],   // 薰衣草紫
    [253, 186, 116],   // 暖橘蜜桃
    [147, 197, 253],   // 晴空粉藍
    [167, 243, 208],   // 夢幻粉綠
    [254, 243, 199],   // 香草米黃
    [255, 255, 255]    // 水晶白
  ],

  // 微光水晶色盤
  etherealCrystal: [
    [8, 20, 32],       // 深海藍底
    [103, 232, 249],   // 水晶碧藍
    [165, 180, 252],   // 淺紫晶瑩
    [196, 181, 253],   // 冰霜紫
    [224, 242, 254],   // 冰川白
    [15, 118, 110],    // 深水碧藍
    [30, 41, 59],      // 灰藍石影
    [255, 255, 255]    // 晶透白
  ],

  // 賽博霓虹色盤
  cyberpunk: [
    [10, 10, 26],     // 深藍底色
    [0, 240, 255],    // 霓虹青
    [255, 0, 85],     // 霓虹粉紅
    [255, 153, 0],    // 賽博橘
    [147, 0, 255],    // 迷幻紫
    [57, 255, 20],    // 毒綠
    [0, 25, 100],     // 靛藍
    [230, 255, 255]   // 極光白
  ],

  // PICO-8 經典 16 色
  pico8: [
    [0, 0, 0],        // 0: 黑
    [29, 43, 83],     // 1: 深藍
    [126, 37, 83],    // 2: 深紅紫
    [0, 135, 81],     // 3: 深綠
    [171, 82, 54],    // 4: 棕
    [95, 87, 79],     // 5: 深灰
    [194, 195, 199],  // 6: 淺灰
    [255, 241, 224],  // 7: 白
    [255, 0, 77],     // 8: 紅
    [255, 163, 0],    // 9: 橘
    [255, 236, 39],   // 10: 黃
    [0, 228, 54],     // 11: 綠
    [41, 173, 255],   // 12: 藍
    [131, 118, 156],  // 13: 靛藍
    [255, 119, 168],  // 14: 粉紅
    [255, 204, 170]   // 15: 桃
  ],

  // NES (FC 紅白機精選色)
  nes: [
    [0, 0, 0], [252, 252, 252], [188, 188, 188], [116, 116, 116],
    [252, 0, 0], [184, 0, 0], [228, 92, 16], [172, 124, 0],
    [0, 168, 0], [0, 120, 0], [0, 136, 136], [0, 112, 236],
    [60, 188, 252], [0, 0, 168], [148, 0, 132], [228, 0, 88]
  ],

  // GameBoy Classic 4 階綠 (模擬點陣液晶)
  gameboy: [
    [15, 56, 15],     // 最深綠 (黑)
    [48, 98, 48],     // 深綠
    [139, 172, 15],   // 淺綠
    [155, 188, 15]    // 最淺綠 (白)
  ],

  // Sweetie 16 粉彩復古色
  sweetie16: [
    [26, 28, 44], [93, 39, 93], [177, 62, 83], [239, 125, 87],
    [255, 201, 110], [167, 240, 112], [56, 183, 100], [37, 113, 121],
    [41, 54, 111], [59, 93, 201], [65, 166, 246], [115, 239, 247],
    [244, 244, 244], [148, 176, 194], [86, 108, 134], [51, 60, 87]
  ],

  // 黑白高對比
  monochrome: [
    [0, 0, 0],
    [50, 50, 50],
    [100, 100, 100],
    [150, 150, 150],
    [200, 200, 200],
    [255, 255, 255]
  ]
};

// 2. Bayer 抖動矩陣
const BAYER_4X4 = [
  [ 0,  8,  2, 10],
  [12,  4, 14,  6],
  [ 3, 11,  1,  9],
  [15,  7, 13,  5]
];

const BAYER_8X8 = [
  [ 0, 48, 12, 60,  3, 51, 15, 63],
  [32, 16, 44, 28, 35, 19, 47, 31],
  [ 8, 56,  4, 52, 11, 59,  7, 55],
  [40, 24, 36, 20, 43, 27, 39, 23],
  [ 2, 50, 14, 62,  1, 49, 13, 61],
  [34, 18, 46, 30, 33, 17, 45, 29],
  [10, 58,  6, 54,  9, 57,  5, 53],
  [42, 26, 38, 22, 41, 25, 37, 21]
];

// 數值限制函數
function clamp(val, min = 0, max = 255) {
  return Math.max(min, Math.min(max, val));
}

// 尋找最近的色盤顏色 (RGB 距離)
export function findNearestColor(r, g, b, paletteName) {
  const colors = PALETTES[paletteName];
  if (!colors) return [r, g, b];
  
  let minDistance = Infinity;
  let nearestColor = colors[0];
  
  for (let i = 0; i < colors.length; i++) {
    const c = colors[i];
    const dist = (r - c[0]) ** 2 + (g - c[1]) ** 2 + (b - c[2]) ** 2;
    if (dist < minDistance) {
      minDistance = dist;
      nearestColor = c;
    }
  }
  
  return nearestColor;
}

// 影像調整效果 (亮度、對比、飽和度)
export function adjustColor(r, g, b, brightness, contrast, saturation) {
  // 1. 亮度 (Brightness)
  if (brightness !== 100) {
    const factor = brightness / 100;
    r *= factor;
    g *= factor;
    b *= factor;
  }
  
  // 2. 對比 (Contrast)
  if (contrast !== 100) {
    const factor = contrast / 100;
    r = ((r - 128) * factor) + 128;
    g = ((g - 128) * factor) + 128;
    b = ((b - 128) * factor) + 128;
  }
  
  // 3. 飽和度 (Saturation)
  if (saturation !== 100) {
    const factor = saturation / 100;
    const gray = 0.299 * r + 0.587 * g + 0.114 * b;
    r = gray + (r - gray) * factor;
    g = gray + (g - gray) * factor;
    b = gray + (b - gray) * factor;
  }
  
  return [
    clamp(Math.round(r)),
    clamp(Math.round(g)),
    clamp(Math.round(b))
  ];
}

/**
 * 像素化核心處理函數 (運行在 offscreen canvas 的像素陣列上)
 * @param {ImageData} imageData - offscreen canvas 的像素資料
 * @param {Object} params - 風格參數
 * @param {string} params.palette - 色盤名稱 ('cyberpunk', 'pico8', etc.)
 * @param {string} params.dither - 抖動模式 ('bayer4', 'bayer8', 'none')
 * @param {number} params.ditherSpread - 抖動強度 (0.1 - 3.0)
 * @param {boolean} params.outline - 是否描邊
 * @param {number} params.outlineThreshold - 描邊閾值 (10 - 150)
 * @param {number} params.brightness - 亮度
 * @param {number} params.contrast - 對比
 * @param {number} params.saturation - 飽和度
 */
export function processPixelArt(imageData, params) {
  const data = imageData.data;
  const width = imageData.width;
  const height = imageData.height;
  
  // 為了描邊，我們需要複製一份原始的像素資料來檢索鄰近像素
  let originalData = null;
  if (params.outline) {
    originalData = new Uint8ClampedArray(data);
  }

  // 1. 遍歷處理每個像素 (套用亮度/對比/飽和度、抖動、色盤對齊)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      let r = data[idx];
      let g = data[idx + 1];
      let b = data[idx + 2];
      const a = data[idx + 3];

      // 如果像素是透明的，直接跳過 (保留透明度)
      if (a < 10) continue;

      // 影像微調 (亮度/對比/飽和度)
      [r, g, b] = adjustColor(r, g, b, params.brightness, params.contrast, params.saturation);

      // 套用抖動 (Dithering)
      if (params.palette !== 'original') {
        let ditherVal = 0;
        
        if (params.dither === 'bayer4') {
          const matrixVal = BAYER_4X4[y % 4][x % 4];
          ditherVal = (matrixVal / 16.0 - 0.5) * params.ditherSpread * 128;
        } else if (params.dither === 'bayer8') {
          const matrixVal = BAYER_8X8[y % 8][x % 8];
          ditherVal = (matrixVal / 64.0 - 0.5) * params.ditherSpread * 128;
        }
        
        r = clamp(r + ditherVal);
        g = clamp(g + ditherVal);
        b = clamp(b + ditherVal);
        
        // 對齊色盤顏色
        const [nr, ng, nb] = findNearestColor(r, g, b, params.palette);
        data[idx] = nr;
        data[idx + 1] = ng;
        data[idx + 2] = nb;
      } else {
        // 如果是原始顏色，只套用影像微調
        data[idx] = r;
        data[idx + 1] = g;
        data[idx + 2] = b;
      }
    }
  }

  // 2. 套用邊緣描邊 (Outline) - 使用 Sobel-like 算子在原圖亮度上進行比較
  if (params.outline && originalData) {
    const getLuminance = (px, py) => {
      // 邊界防禦
      const cx = clamp(px, 0, width - 1);
      const cy = clamp(py, 0, height - 1);
      const oIdx = (cy * width + cx) * 4;
      const r = originalData[oIdx];
      const g = originalData[oIdx + 1];
      const b = originalData[oIdx + 2];
      const a = originalData[oIdx + 3];
      if (a < 50) return 0; // 透明視為暗色/背景
      return 0.299 * r + 0.587 * g + 0.114 * b;
    };

    // 儲存需要畫黑框的像素位置
    const outlineBuffer = new Uint8Array(width * height);

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = (y * width + x) * 4;
        
        // 邊界像素不做描邊
        if (x === 0 || y === 0 || x === width - 1 || y === height - 1) continue;

        // 透明像素不做內部描邊，但如果其鄰近是不透明的，可能需要外部描邊
        if (originalData[idx + 3] < 10) continue;

        const currentLum = getLuminance(x, y);

        // 比較右方與下方鄰近像素
        const rightLum = getLuminance(x + 1, y);
        const bottomLum = getLuminance(x, y + 1);

        // 計算亮度差值
        const diffRight = Math.abs(currentLum - rightLum);
        const diffBottom = Math.abs(currentLum - bottomLum);

        // 差值大於閾值，標記為邊界
        if (diffRight > params.outlineThreshold || diffBottom > params.outlineThreshold) {
          outlineBuffer[y * width + x] = 1;
        }
      }
    }

    // 將邊界標記寫入最終資料陣列 (畫上黑色外框，或深色外框)
    const outlineColor = [0, 0, 0]; // 預設使用純黑描邊
    
    for (let i = 0; i < outlineBuffer.length; i++) {
      if (outlineBuffer[i] === 1) {
        const idx = i * 4;
        data[idx] = outlineColor[0];
        data[idx + 1] = outlineColor[1];
        data[idx + 2] = outlineColor[2];
        data[idx + 3] = 255; // 描邊強制不透明
      }
    }
  }
}
