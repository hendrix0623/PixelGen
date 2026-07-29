# 👾 PixelCraft Studio (像素工坊)

PixelCraft Studio 是一個完全執行於瀏覽器端的**復古像素風格圖片與影片產生器**。無需安裝任何後端依賴，即可將您上傳的圖片或影片轉換為高品質的像素風格藝術，並套用動態粒子天氣、霓虹閃爍、CRT 復古掃描線與色差後製特效，最後匯出成適合 Instagram Reels、TikTok 或其他社群平台分享的動態影片 (MP4/WebM) 或靜態圖 (PNG)。

👉 **[立即線上體驗 Live Demo](https://YOUR-GITHUB-USERNAME.github.io/YOUR-REPO-NAME/)** *(請將此網址改為您部署後的 GitHub Pages 網址)*

---

## 🎨 核心特色

1. **實時像素渲染**：使用 HTML5 Canvas 與 Nearest-Neighbor 演算法，實時將圖片與影片幀進行物理級降像素處理。
2. **多款經典復古色盤**：
   - **Cyberpunk Synthwave**：霓虹青、粉紅、橘與迷幻紫的經典賽博配色。
   - **PICO-8**：復古遊戲主機的 16 色限定色盤。
   - **NES**：FC 紅白機的 8-bit 經典顯色。
   - **GameBoy Classic**：懷舊的 4 階點陣液晶綠色調。
   - **Sweetie 16**：現代像素繪師喜愛的復古粉彩色盤。
   - **Monochrome**：高對比的灰階黑白世界。
3. **網點抖動 (Dithering)**：支援 Bayer 4x4 與 Bayer 8x8 抖動演算法，在限制的色盤下渲染出復古網點漸變與光影層次。
4. **邊緣黑框描邊 (Outline)**：像素畫大師的靈魂！基於亮度差值的邊緣檢測，自動繪製粗細可調的輪廓黑線。
5. **像素級雨雪粒子**：在低解析度小畫布上生成 diagonal 雨滴與飄落雪花，放大後粒子本身亦呈現完美的像素顆粒感。
6. **動態霓虹閃爍**：隨機與呼吸波動結合的色盤改寫，讓畫面的霓虹招牌具有忽明忽暗、短路顫抖的夜都市氣氛。
7. **極致 CRT 後製遮罩**：高解析度疊加的掃描線 (Scanlines)、暗角 (Vignette) 以及 CRT 螢幕物理微凸弧度，模擬街機螢幕物理質感。
8. **高畫質影音匯出**：內建影音編碼器，可選擇 5 秒、10 秒、15 秒長度，一鍵錄製導出 30 FPS 高位元率的 WebM/MP4 循環影片。

---

## 🚀 本地開發與啟動

本專案採用純前端靜態架構，無 NPM 編譯繁瑣步驟，極速載入且開箱即用。

### 使用 Python 快速啟動
1. 確保您的系統已安裝 Python 3。
2. 在專案根目錄執行：
   ```bash
   python3 -m http.server 8000
   ```
3. 打開瀏覽器輸入：`http://localhost:8000` 即可進行本地編輯與即時預覽。

---

## 🌐 部署至 GitHub Pages (公開線上體驗)

本專案非常適合託管於免費的 **GitHub Pages** 上：

1. **建立 GitHub 儲存庫**：在 GitHub 上建立一個新的公開 (Public) 專案。
2. **將本地程式碼推送至 GitHub**：
   ```bash
   git init
   git add .
   git commit -m "feat: init PixelCraft Studio"
   git branch -M main
   git remote add origin https://github.com/您的用戶名/您的專案名.git
   git push -u origin main
   ```
3. **開啟 GitHub Pages 服務**：
   - 進入 GitHub 專案頁面，點選右上角的 **Settings** (設定)。
   - 在左側選單中找到並點選 **Pages**。
   - 在 **Build and deployment** -> **Source** 選擇 `Deploy from a branch`。
   - 在 **Branch** 選項選擇 `main` 分支與 `/ (root)` 資料夾，並點選 **Save** (儲存)。
   - 等待約 1-2 分鐘後重新整理頁面，GitHub 就會為您生成一個公開的靜態網頁網址（如 `https://username.github.io/reponame/`）！

---

## 📂 專案檔案結構

```text
├── index.html          # 主頁面結構與控制面板
├── style.css           # 賽博朋克玻璃擬態與 CRT 顯示器樣式
├── app.js              # 全域狀態控制、事件處理與彩現 loop
├── pixelator.js        # 核心像素化、色盤尋找、抖動與描邊演算法
├── effects.js          # 下雨、下雪、霓虹閃爍、色差 (RGB Split) 運算
├── recorder.js         # Canvas 影像串流錄影與 WebM/MP4 生成導出
├── .gitignore          # 忽略 OS 與編輯器快取檔案
└── samples/            # 預載高品質範例圖片
    ├── cyberpunk_city.png
    ├── retro_car.png
    └── cyberpunk_portrait.png
```

---

## 📜 授權協議

本專案使用 [MIT License](LICENSE) 授權發佈。
