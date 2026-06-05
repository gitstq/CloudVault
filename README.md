<div align="center">

# 🔐 CloudVault

**轻量级零依赖密码管理器 · 纯前端实现**

[简体中文](#简体中文) · [繁體中文](#繁體中文) · [English](#english)

[![MIT License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![No Dependencies](https://img.shields.io/badge/dependencies-zero-green.svg)]()
[![Pure Frontend](https://img.shields.io/badge/architecture-pure%20frontend-orange.svg)]()

</div>

---

## 简体中文

### 🎉 项目介绍

在数字时代，密码管理已成为每个人日常安全的核心环节。然而，市面上大多数密码管理器要么需要注册账号、上传数据到云端，要么依赖繁重的技术栈和后端服务。这些方案在带来便利的同时，也引入了潜在的安全风险和隐私隐患。

**CloudVault** 诞生于一个简单的理念：**你的密码，只属于你自己**。

CloudVault 是一款轻量级、零依赖的纯前端密码管理器。所有数据通过 AES-256-GCM 加密后存储在浏览器本地（IndexedDB），**零网络传输**，无需注册账号，无需后端服务器。你只需记住一个主密码，即可安全地管理所有密码。

**核心价值**：
- 🔒 **隐私至上** — 数据永远不会离开你的浏览器
- 🪶 **极致轻量** — 零依赖，纯 HTML/CSS/JS 实现
- 🚀 **即开即用** — 无需安装，打开网页即可使用
- 🛡️ **军工级加密** — PBKDF2 + AES-256-GCM，与主流密码管理器同等安全级别

**差异化亮点**：
- 不依赖任何第三方加密库，直接使用浏览器原生 **Web Crypto API**
- 无需 Node.js、无需构建工具、无需后端 — 一个 HTML 文件即可运行
- 完整的密码管理功能：生成、分类、搜索、收藏、导入导出一应俱全

---

### ✨ 核心特性

- 🔑 **主密码认证** — 采用 **PBKDF2（600,000 次迭代）** + **AES-256-GCM** 加密方案，暴力破解成本极高
- 📦 **密码库管理** — 支持 **添加 / 编辑 / 删除 / 搜索 / 分类 / 收藏**，井井有条地管理所有凭证
- 🎲 **密码生成器** — 可配置 **长度 / 字符集 / 强度评估**，告别弱密码
- 📤 **导入导出** — 支持 **加密 JSON / CSV** 格式，数据迁移无障碍
- 🛡️ **安全特性** — **零网络传输** / **剪贴板自动清除** / **自动锁定**，多重防护
- 🎨 **精美 UI** — **深色 / 浅色主题** 切换 / **响应式设计**，桌面端与移动端均完美适配

---

### 🚀 快速开始

#### 环境要求

- 现代浏览器（**Chrome 90+**、**Firefox 89+**、**Safari 15+**、**Edge 90+**）
- 无需 Node.js、无需任何构建工具
- 无需后端服务器

#### 安装与启动

```bash
# 克隆仓库
git clone https://github.com/gitstq/CloudVault.git
cd CloudVault

# 方法1：直接打开（推荐用于快速体验）
open index.html        # macOS
xdg-open index.html    # Linux
start index.html       # Windows

# 方法2：本地 HTTP 服务器（推荐用于日常使用）
python3 -m http.server 8080
# 然后访问 http://localhost:8080
```

> 💡 **提示**：推荐使用方法2（本地 HTTP 服务器），以确保 IndexedDB 和 Web Crypto API 的完整功能支持。

---

### 📖 详细使用指南

#### 首次使用

1. 打开 `index.html`，首次访问将引导你设置 **主密码**
2. 主密码是解锁密码库的唯一凭证，**请务必牢记**（CloudVault 无法帮你找回主密码）
3. 设置完成后，即可进入密码管理主界面

#### 添加密码

1. 点击 **「添加密码」** 按钮
2. 填写网站名称、网址、用户名等信息
3. 使用内置密码生成器创建强密码，或手动输入
4. 选择分类标签，点击保存

#### 密码生成器

- 点击生成器图标，设置 **密码长度**（建议 16 位以上）
- 勾选需要的 **字符类型**：大写字母、小写字母、数字、特殊符号
- 实时查看 **密码强度评估**，确保密码足够安全
- 一键复制生成的密码

#### 导入导出

- **导出**：点击设置中的导出按钮，选择 **加密 JSON** 或 **CSV** 格式
- **导入**：支持从加密 JSON 或 CSV 文件导入已有密码数据
- ⚠️ 导出的加密文件请妥善保管，切勿上传至公共网盘

#### 主题切换

- 点击界面右上角的 **主题切换按钮**
- 支持 **深色模式** 和 **浅色模式** 自由切换
- 主题偏好将自动保存，下次访问时自动应用

---

### 🔒 安全架构

CloudVault 的安全设计遵循 **"零信任、零传输"** 原则：

#### 加密方案详解

| 组件 | 方案 | 说明 |
|------|------|------|
| 密钥派生 | **PBKDF2-HMAC-SHA256** | 600,000 次迭代，有效抵御暴力破解 |
| 数据加密 | **AES-256-GCM** | 认证加密，同时保证机密性和完整性 |
| 随机数生成 | **crypto.getRandomValues()** | 密码学安全随机数生成器（CSPRNG） |
| 数据存储 | **IndexedDB** | 浏览器本地存储，数据不离开设备 |

#### 安全设计理念

- **零网络传输**：所有数据操作均在浏览器本地完成，不向任何服务器发送数据
- **零知识架构**：即使有人获取了你的 IndexedDB 数据，没有主密码也无法解密
- **剪贴板自动清除**：复制密码后，剪贴板将在短时间内自动清除，防止密码泄露
- **自动锁定**：一段时间无操作后自动锁定密码库，防止未授权访问
- **原生加密**：使用 Web Crypto API 而非第三方库，减少攻击面

---

### 💡 设计思路与迭代规划

#### 技术选型原因

CloudVault 的灵感来源于 GitHub 安全工具的热度趋势（如 Gitleaks 等）以及密码管理的普遍痛点。在技术选型上，我们做出了以下决策：

- **纯前端方案**：确保零服务端依赖、零网络传输，从根本上消除服务器被攻击的风险
- **Web Crypto API**：使用浏览器原生加密接口，避免引入第三方加密库，减少供应链攻击风险
- **IndexedDB**：相比 localStorage 提供更大的存储空间（通常可达数百 MB）和更好的查询性能
- **Vanilla JS + Tailwind CSS CDN**：零构建工具依赖，保持极致轻量，即开即用

#### 后续迭代规划

- 🌐 **浏览器扩展版本** — 开发 Chrome / Firefox 扩展，实现浏览器内无缝集成
- 🔢 **TOTP 两步验证码管理** — 内置 TOTP 生成器，统一管理动态验证码
- 🩺 **密码健康检查** — 自动检测重复密码、弱密码，提供安全建议
- 🔄 **浏览器自动填充集成** — 通过浏览器扩展实现网页密码自动填充
- 📱 **多设备同步方案** — 基于 WebRTC P2P 的端到端加密同步，无需中心服务器

---

### 🤝 贡献指南

我们欢迎并感谢所有形式的贡献！无论是提交 Bug、改进文档，还是贡献代码。

#### 提交 Pull Request

1. **Fork** 本仓库
2. 创建特性分支：`git checkout -b feature/your-feature-name`
3. 提交更改：`git commit -m 'feat: 添加某功能'`
4. 推送分支：`git push origin feature/your-feature-name`
5. 提交 **Pull Request**

#### Commit 规范

请遵循 [Conventional Commits](https://www.conventionalcommits.org/) 规范：

- `feat:` 新功能
- `fix:` Bug 修复
- `docs:` 文档更新
- `style:` 代码格式调整
- `refactor:` 代码重构
- `test:` 测试相关
- `chore:` 构建/工具链相关

#### 提交 Issue

- 使用清晰的标题描述问题
- 附上复现步骤和浏览器环境信息
- 如有可能，附上截图

---

### 📄 开源协议

本项目基于 [MIT License](LICENSE) 开源。

```
MIT License

Copyright (c) 2025 CloudVault Contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

<div align="center">

**用最简单的方式，守护最重要的密码。**

⭐ 如果这个项目对你有帮助，欢迎 Star 支持！

</div>

---

## 繁體中文

### 🎉 專案介紹

在數位時代，密碼管理已成為每個人日常安全的核心環節。然而，市面上大多數密碼管理器要麼需要註冊帳號、上傳資料到雲端，要麼依賴繁重的技術棧和後端服務。這些方案在帶來便利的同時，也引入了潛在的安全風險和隱私隱患。

**CloudVault** 誕生於一個簡單的理念：**你的密碼，只屬於你自己**。

CloudVault 是一款輕量級、零依賴的純前端密碼管理器。所有資料透過 AES-256-GCM 加密後儲存在瀏覽器本地（IndexedDB），**零網路傳輸**，無需註冊帳號，無需後端伺服器。你只需記住一個主密碼，即可安全地管理所有密碼。

**核心價值**：
- 🔒 **隱私至上** — 資料永遠不會離開你的瀏覽器
- 🪶 **極致輕量** — 零依賴，純 HTML/CSS/JS 實作
- 🚀 **即開即用** — 無需安裝，打開網頁即可使用
- 🛡️ **軍工級加密** — PBKDF2 + AES-256-GCM，與主流密碼管理器同等安全級別

**差異化亮點**：
- 不依賴任何第三方加密函式庫，直接使用瀏覽器原生 **Web Crypto API**
- 無需 Node.js、無需建置工具、無需後端 — 一個 HTML 檔案即可運行
- 完整的密碼管理功能：生成、分類、搜尋、收藏、匯入匯出一應俱全

---

### ✨ 核心特性

- 🔑 **主密碼認證** — 採用 **PBKDF2（600,000 次疊代）** + **AES-256-GCM** 加密方案，暴力破解成本極高
- 📦 **密碼庫管理** — 支援 **新增 / 編輯 / 刪除 / 搜尋 / 分類 / 收藏**，井然有序地管理所有憑證
- 🎲 **密碼產生器** — 可配置 **長度 / 字元集 / 強度評估**，告別弱密碼
- 📤 **匯入匯出** — 支援 **加密 JSON / CSV** 格式，資料遷移無障礙
- 🛡️ **安全特性** — **零網路傳輸** / **剪貼簿自動清除** / **自動鎖定**，多重防護
- 🎨 **精美 UI** — **深色 / 淺色主題** 切換 / **響應式設計**，桌面端與行動裝置均完美適配

---

### 🚀 快速開始

#### 環境需求

- 現代瀏覽器（**Chrome 90+**、**Firefox 89+**、**Safari 15+**、**Edge 90+**）
- 無需 Node.js、無需任何建置工具
- 無需後端伺服器

#### 安裝與啟動

```bash
# 複製倉庫
git clone https://github.com/gitstq/CloudVault.git
cd CloudVault

# 方法1：直接開啟（推薦用於快速體驗）
open index.html        # macOS
xdg-open index.html    # Linux
start index.html       # Windows

# 方法2：本地 HTTP 伺服器（推薦用於日常使用）
python3 -m http.server 8080
# 然後造訪 http://localhost:8080
```

> 💡 **提示**：推薦使用方法2（本地 HTTP 伺服器），以確保 IndexedDB 和 Web Crypto API 的完整功能支援。

---

### 📖 詳細使用指南

#### 首次使用

1. 開啟 `index.html`，首次造訪將引導你設定 **主密碼**
2. 主密碼是解鎖密碼庫的唯一憑證，**請務必牢記**（CloudVault 無法幫你找回主密碼）
3. 設定完成後，即可進入密碼管理主介面

#### 新增密碼

1. 點擊 **「新增密碼」** 按鈕
2. 填寫網站名稱、網址、使用者名稱等資訊
3. 使用內建密碼產生器建立強密碼，或手動輸入
4. 選擇分類標籤，點擊儲存

#### 密碼產生器

- 點擊產生器圖示，設定 **密碼長度**（建議 16 位元以上）
- 勾選需要的 **字元類型**：大寫字母、小寫字母、數字、特殊符號
- 即時查看 **密碼強度評估**，確保密碼足夠安全
- 一鍵複製產生的密碼

#### 匯入匯出

- **匯出**：點擊設定中的匯出按鈕，選擇 **加密 JSON** 或 **CSV** 格式
- **匯入**：支援從加密 JSON 或 CSV 檔案匯入已有密碼資料
- ⚠️ 匯出的加密檔案請妥善保管，切勿上傳至公共雲端硬碟

#### 主題切換

- 點擊介面右上角的 **主題切換按鈕**
- 支援 **深色模式** 和 **淺色模式** 自由切換
- 主題偏好將自動儲存，下次造訪時自動套用

---

### 🔒 安全架構

CloudVault 的安全設計遵循 **「零信任、零傳輸」** 原則：

#### 加密方案詳解

| 元件 | 方案 | 說明 |
|------|------|------|
| 金鑰派生 | **PBKDF2-HMAC-SHA256** | 600,000 次疊代，有效抵禦暴力破解 |
| 資料加密 | **AES-256-GCM** | 認證加密，同時保證機密性和完整性 |
| 隨機數產生 | **crypto.getRandomValues()** | 密碼學安全隨機數產生器（CSPRNG） |
| 資料儲存 | **IndexedDB** | 瀏覽器本地儲存，資料不離開裝置 |

#### 安全設計理念

- **零網路傳輸**：所有資料操作均在瀏覽器本地完成，不向任何伺服器傳送資料
- **零知識架構**：即使有人取得你的 IndexedDB 資料，沒有主密碼也無法解密
- **剪貼簿自動清除**：複製密碼後，剪貼簿將在短時間內自動清除，防止密碼外洩
- **自動鎖定**：一段時間無操作後自動鎖定密碼庫，防止未授權存取
- **原生加密**：使用 Web Crypto API 而非第三方函式庫，減少攻擊面

---

### 💡 設計思路與迭代規劃

#### 技術選型原因

CloudVault 的靈感來源於 GitHub 安全工具的熱度趨勢（如 Gitleaks 等）以及密碼管理的普遍痛點。在技術選型上，我們做出了以下決策：

- **純前端方案**：確保零伺服器端依賴、零網路傳輸，從根本上消除伺服器被攻擊的風險
- **Web Crypto API**：使用瀏覽器原生加密介面，避免引入第三方加密函式庫，減少供應鏈攻擊風險
- **IndexedDB**：相比 localStorage 提供更大的儲存空間（通常可達數百 MB）和更好的查詢效能
- **Vanilla JS + Tailwind CSS CDN**：零建置工具依賴，保持極致輕量，即開即用

#### 後續迭代規劃

- 🌐 **瀏覽器擴充功能版本** — 開發 Chrome / Firefox 擴充功能，實現瀏覽器內無縫整合
- 🔢 **TOTP 兩步驟驗證碼管理** — 內建 TOTP 產生器，統一管理動態驗證碼
- 🩺 **密碼健康檢查** — 自動偵測重複密碼、弱密碼，提供安全建議
- 🔄 **瀏覽器自動填入整合** — 透過瀏覽器擴充功能實現網頁密碼自動填入
- 📱 **多裝置同步方案** — 基於 WebRTC P2P 的端對端加密同步，無需中心伺服器

---

### 🤝 貢獻指南

我們歡迎並感謝所有形式的貢獻！無論是提交 Bug、改進文件，還是貢獻程式碼。

#### 提交 Pull Request

1. **Fork** 本倉庫
2. 建立特性分支：`git checkout -b feature/your-feature-name`
3. 提交變更：`git commit -m 'feat: 新增某功能'`
4. 推送分支：`git push origin feature/your-feature-name`
5. 提交 **Pull Request**

#### Commit 規範

請遵循 [Conventional Commits](https://www.conventionalcommits.org/) 規範：

- `feat:` 新功能
- `fix:` Bug 修復
- `docs:` 文件更新
- `style:` 程式碼格式調整
- `refactor:` 程式碼重構
- `test:` 測試相關
- `chore:` 建置/工具鏈相關

#### 提交 Issue

- 使用清晰的標題描述問題
- 附上重現步驟和瀏覽器環境資訊
- 如有可能，附上截圖

---

### 📄 開源協議

本專案基於 [MIT License](LICENSE) 開源。

```
MIT License

Copyright (c) 2025 CloudVault Contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

<div align="center">

**用最簡單的方式，守護最重要的密碼。**

⭐ 如果這個專案對你有幫助，歡迎 Star 支持！

</div>

---

## English

### 🎉 Introduction

In the digital age, password management has become a core aspect of everyday security. Yet most password managers on the market either require account registration with cloud uploads, or depend on heavy tech stacks and backend services. While these solutions offer convenience, they also introduce potential security risks and privacy concerns.

**CloudVault** was born from a simple philosophy: **Your passwords belong to you, and only you.**

CloudVault is a lightweight, zero-dependency, pure-frontend password manager. All data is encrypted with AES-256-GCM and stored locally in your browser (IndexedDB) with **zero network transmission**. No account registration, no backend server required. Just remember one master password, and you're ready to securely manage all your credentials.

**Core Values**:
- 🔒 **Privacy First** — Your data never leaves your browser
- 🪶 **Ultra Lightweight** — Zero dependencies, pure HTML/CSS/JS implementation
- 🚀 **Ready to Use** — No installation needed, just open the page and go
- 🛡️ **Military-Grade Encryption** — PBKDF2 + AES-256-GCM, matching the security level of mainstream password managers

**What Sets Us Apart**:
- No third-party crypto libraries — uses the browser's native **Web Crypto API** directly
- No Node.js, no build tools, no backend — runs from a single HTML file
- Full-featured password management: generation, categorization, search, favorites, import/export — all included

---

### ✨ Core Features

- 🔑 **Master Password Authentication** — **PBKDF2 (600,000 iterations)** + **AES-256-GCM** encryption scheme, making brute-force attacks computationally infeasible
- 📦 **Vault Management** — **Add / Edit / Delete / Search / Categorize / Favorite** — keep all your credentials organized
- 🎲 **Password Generator** — Configurable **length / character sets / strength assessment**, say goodbye to weak passwords
- 📤 **Import & Export** — Supports **encrypted JSON / CSV** formats for seamless data migration
- 🛡️ **Security Features** — **Zero network transmission** / **Auto clipboard clearing** / **Auto-lock**, multiple layers of protection
- 🎨 **Beautiful UI** — **Dark / Light theme** toggle / **Responsive design**, perfect on both desktop and mobile

---

### 🚀 Quick Start

#### Requirements

- A modern browser (**Chrome 90+**, **Firefox 89+**, **Safari 15+**, **Edge 90+**)
- No Node.js, no build tools required
- No backend server needed

#### Installation & Launch

```bash
# Clone the repository
git clone https://github.com/gitstq/CloudVault.git
cd CloudVault

# Option 1: Open directly (recommended for quick tryout)
open index.html        # macOS
xdg-open index.html    # Linux
start index.html       # Windows

# Option 2: Local HTTP server (recommended for daily use)
python3 -m http.server 8080
# Then visit http://localhost:8080
```

> 💡 **Tip**: Option 2 (local HTTP server) is recommended to ensure full support for IndexedDB and Web Crypto API.

---

### 📖 Detailed User Guide

#### First-Time Setup

1. Open `index.html` — you'll be guided to set up a **master password** on first visit
2. The master password is the sole key to unlocking your vault — **please memorize it** (CloudVault cannot recover it for you)
3. Once set up, you'll enter the main password management interface

#### Adding a Password

1. Click the **"Add Password"** button
2. Fill in the website name, URL, username, and other details
3. Use the built-in password generator to create a strong password, or enter one manually
4. Select a category tag and click save

#### Password Generator

- Click the generator icon and set the **password length** (16+ characters recommended)
- Toggle the desired **character types**: uppercase, lowercase, digits, special symbols
- View the **real-time strength assessment** to ensure your password is secure
- Copy the generated password with one click

#### Import & Export

- **Export**: Click the export button in settings and choose **encrypted JSON** or **CSV** format
- **Import**: Import existing password data from encrypted JSON or CSV files
- ⚠️ Keep exported encrypted files safe and never upload them to public cloud storage

#### Theme Switching

- Click the **theme toggle button** in the top-right corner of the interface
- Switch freely between **Dark Mode** and **Light Mode**
- Your theme preference is automatically saved and applied on your next visit

---

### 🔒 Security Architecture

CloudVault's security design follows the principle of **"Zero Trust, Zero Transmission"**:

#### Encryption Scheme Details

| Component | Scheme | Description |
|-----------|--------|-------------|
| Key Derivation | **PBKDF2-HMAC-SHA256** | 600,000 iterations, effectively resistant to brute-force attacks |
| Data Encryption | **AES-256-GCM** | Authenticated encryption ensuring both confidentiality and integrity |
| Random Number Generation | **crypto.getRandomValues()** | Cryptographically Secure Pseudo-Random Number Generator (CSPRNG) |
| Data Storage | **IndexedDB** | Browser-local storage — data never leaves your device |

#### Security Design Philosophy

- **Zero Network Transmission**: All data operations are performed locally in the browser; no data is ever sent to any server
- **Zero-Knowledge Architecture**: Even if someone gains access to your IndexedDB data, it cannot be decrypted without the master password
- **Auto Clipboard Clearing**: After copying a password, the clipboard is automatically cleared after a short period to prevent leakage
- **Auto-Lock**: The vault automatically locks after a period of inactivity to prevent unauthorized access
- **Native Cryptography**: Uses the Web Crypto API instead of third-party libraries, minimizing the attack surface

---

### 💡 Design Philosophy & Roadmap

#### Technical Decisions

CloudVault was inspired by the trending popularity of GitHub security tools (such as Gitleaks) and the universal pain points of password management. Here are the key technical decisions we made:

- **Pure Frontend Approach**: Eliminates all server-side dependencies and network transmission, fundamentally removing the risk of server-side attacks
- **Web Crypto API**: Leverages the browser's native cryptographic interface, avoiding third-party crypto libraries and reducing supply chain attack risks
- **IndexedDB**: Offers significantly larger storage capacity (typically hundreds of MB) and better query performance compared to localStorage
- **Vanilla JS + Tailwind CSS CDN**: Zero build tool dependencies, maintaining an ultra-lightweight footprint for instant usability

#### Roadmap

- 🌐 **Browser Extension** — Chrome / Firefox extensions for seamless in-browser integration
- 🔢 **TOTP Two-Factor Authentication** — Built-in TOTP generator for managing dynamic verification codes
- 🩺 **Password Health Check** — Automatic detection of duplicate and weak passwords with actionable security recommendations
- 🔄 **Browser Autofill Integration** — Automatic password autofill on websites via browser extension
- 📱 **Multi-Device Sync** — End-to-end encrypted synchronization via WebRTC P2P, with no central server required

---

### 🤝 Contributing

We welcome and appreciate contributions of all kinds — whether it's reporting bugs, improving documentation, or contributing code.

#### Submitting a Pull Request

1. **Fork** this repository
2. Create a feature branch: `git checkout -b feature/your-feature-name`
3. Commit your changes: `git commit -m 'feat: add some feature'`
4. Push the branch: `git push origin feature/your-feature-name`
5. Submit a **Pull Request**

#### Commit Convention

Please follow the [Conventional Commits](https://www.conventionalcommits.org/) specification:

- `feat:` New feature
- `fix:` Bug fix
- `docs:` Documentation update
- `style:` Code formatting
- `refactor:` Code refactoring
- `test:` Testing related
- `chore:` Build/toolchain related

#### Submitting an Issue

- Use a clear and descriptive title
- Include steps to reproduce and your browser environment details
- Attach screenshots when possible

---

### 📄 License

This project is licensed under the [MIT License](LICENSE).

```
MIT License

Copyright (c) 2025 CloudVault Contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

<div align="center">

**The simplest way to guard what matters most — your passwords.**

⭐ If you find this project helpful, please consider giving it a Star!

</div>
