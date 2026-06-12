# 📊 剧本研判系统 — Script Evaluator

> AI 驱动的剧本可行性评估系统 · 五维度量化分析 · 科学立项决策

专为短剧公司打造的剧本评估工具。上传剧本后，AI 自动从**市场、平台、政策、商业、艺术**五个维度进行深度分析，生成结构化评估报告，辅助立项决策。

---

## ✨ 核心功能

| 模块 | 说明 |
|------|------|
| 📝 **项目管理** | 创建评估项目，管理待评估剧本 |
| 📄 **剧本上传** | 支持 `.txt` / `.docx` / `.pdf` 多种格式 |
| 🧠 **五维度评估** | 市场适配度 · 平台匹配度 · 政策合规度 · 商业潜力 · 艺术质量 |
| 📋 **评估规则库** | 内置市场/平台/政策规则模板，可自定义 |
| 📊 **评估报告** | 自动生成结构化评估报告，含评分 + 改进建议 |
| 🔄 **双模型支持** | DeepSeek / 千问 双模型可切换 |
| 🖥 **桌面应用** | Electron 打包，Mac + Win 离线可用 |

## 🛠 技术栈

- **后端**: Express (Node.js)
- **前端**: 原生 HTML/CSS/JS (SPA)
- **数据库**: sql.js (SQLite WebAssembly)
- **桌面**: Electron 28
- **AI**: DeepSeek / 千问 API
- **文档解析**: Mammoth (docx) + pdf-parse
- **打包**: electron-builder

## 🚀 快速开始

### 安装

```bash
cd script-evaluator
npm install
```

### 配置

```bash
# 编辑 .env 填入 API Key
DEEPSEEK_API_KEY=sk-xxx
DEEPSEEK_BASE_URL=https://api.deepseek.com
```

### 运行

```bash
npm run dev           # 开发模式（热重载）
npm run electron:dev  # 桌面应用模式
```

### 打包

```bash
npm run pack:mac      # macOS DMG
npm run pack:win      # Windows EXE
```

## 📂 项目结构

```
script-evaluator/
├── electron/          # Electron 主进程
├── public/            # 前端页面
├── server/            # Express 后端
│   ├── routes/        # API 路由
│   ├── db/            # 数据库操作
│   └── config.js      # 配置管理
├── prompts/           # 评估提示词模板
│   ├── rules-market.md
│   ├── rules-platform.md
│   └── rules-policy.md
└── package.json
```

## 📸 截图

<!-- TODO: 添加应用截图 -->

---

Built with ❤️ by [泡面番文化](https://github.com/xibei1107)
