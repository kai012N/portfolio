# Portfolio — Jason 的作品集網頁

一個從「大學時做不出來的視覺設計封面」出發的作品集網站。
工業設計出身,這次要用程式碼把當年想做的平面視覺做出來,並以它作為整個作品集的開場封面。

## 🎯 目標

- 一個酷炫的視覺動畫封面(Hero),作為作品集的開端
- 之後逐步加入作品內容頁
- 部署到 GitHub Pages,真正上線

## 🌐 上線網址

https://kai012N.github.io/portfolio/

## 🛠 技術選擇

- **純 HTML / CSS / JavaScript 靜態網站** — 不用框架、不用建置工具
  - GitHub Pages 直接部署,零設定
  - 視覺動畫用 Canvas / WebGL / CSS animation 都能做,完全夠力
  - 原始碼即成品,最適合「讓別人看懂怎麼做的」
- 版本控制:Git + GitHub,每個階段都有 commit 記錄

## 📁 結構

```
01-portfolio/
├── index.html        # 入口頁(封面動畫)
├── css/style.css     # 樣式
├── js/main.js        # 動畫與互動邏輯
├── assets/           # 圖片、字型等素材
└── docs/
    ├── DEVLOG.md     # 開發日誌
    └── DECISIONS.md  # 決策記錄
```

## 🚀 本機預覽

直接用瀏覽器開啟 `index.html`,或:

```bash
python3 -m http.server 8000
# 然後開 http://localhost:8000
```

## 📖 過程記錄

- [開發日誌 DEVLOG](docs/DEVLOG.md)
- [決策記錄 DECISIONS](docs/DECISIONS.md)
