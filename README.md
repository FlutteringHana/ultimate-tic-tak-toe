# 终极井字棋（Ultimate Tic-Tac-Toe）博弈论研究与对战平台

面向博弈论研究小组重构的 **Vite + React 18 + TypeScript + Tailwind CSS + Lucide-React** 公网可部署工程。核心状态机与 AI 引擎已完全解耦，构建产物为纯静态资源（无外部运行时 CDN 依赖），支持在 Vercel、Cloudflare Pages、Netlify、GitHub Pages 或自建 Docker/Nginx 上一键发布。

---

## 目录架构

```text
src/
├── engine/
│   ├── types.ts            # 严格 TypeScript 状态、事件、指标类型定义
│   ├── utttEngine.ts       # 纯函数博弈状态机（变体 A/B、合法路由、胜负与统计）
│   └── utttEngine.test.ts  # Vitest 状态机与规则单元测试
├── ai/
│   ├── utttAI.ts           # 随机 / 启发式(2-ply+路由惩罚) / 迭代加深 Alpha-Beta
│   ├── aiWorker.ts         # Web Worker 异步搜索线程（不阻塞主线程动画）
│   ├── aiClient.ts         # Worker 调度封装（带不可用降级）
│   └── utttAI.test.ts      # AI 单元测试与全自动对弈验证
├── io/
│   └── researchIO.ts       # JSON 导出导入、棋谱串解析、URL 参数分享、内置基准残局
└── components/
    ├── PieceIcons.tsx      # 高对比度 X/O 棋子与宏观占领徽标
    ├── PlayerStatusBar.tsx # 上下状态栏与面对面 180° 旋转视角
    ├── UltimateBoard.tsx   # 9×9 主棋盘、脉冲路由框与 (0~8, 0~8) 坐标显示
    ├── ResearchSidebar.tsx # 规则切换、历史分支、AI 评分面板、导入导出与分享链接
    └── Modals.tsx          # 规则切换确认弹窗与轻提示
```

---

## 本地开发与校验

```bash
npm install
npm run dev        # 启动本地开发服务器
npm test           # 运行 Vitest 状态机与 AI 单元测试
npm run typecheck  # TypeScript 严格类型检查
npm run build      # 打包生产静态文件到 dist/
npm run preview    # 本地预览 dist/ 生产构建结果
```

---

## 公网部署指南

`vite.config.ts` 已配置 `base: "./"`，因此构建产物 `dist/` **兼容根域名与任意二级子路径**（如 GitHub Pages）。

### 1. Vercel（推荐 · 零配置）
- 将仓库推送到 GitHub/GitLab 后在 Vercel 导入项目，已内置 [`vercel.json`](./vercel.json)，自动识别为 Vite 项目。
- 或使用 CLI：
  ```bash
  npx vercel --prod
  ```

### 2. Cloudflare Pages（国内访问友好）
- 在 Cloudflare Dashboard 创建 Pages 项目，连接仓库：
  - Build command: `npm run build`
  - Build output directory: `dist`
- 或直接上传本地构建目录：
  ```bash
  npm run build
  npx wrangler pages deploy dist
  ```

### 3. Netlify
- 已内置 [`netlify.toml`](./netlify.toml)，关联仓库即可自动构建发布，或直接将 `dist/` 拖拽到 Netlify Drop。

### 4. GitHub Pages（全自动 CI/CD）
- 仓库已内置 [`.github/workflows/deploy-pages.yml`](./.github/workflows/deploy-pages.yml)。
- 在 GitHub 仓库 **Settings → Pages → Source** 选择 **GitHub Actions**，推送至 `main` 分支即自动运行测试、构建并上线。

### 5. Docker / 自建服务器（Nginx 静态托管）
- 已提供多阶段 [`Dockerfile`](./Dockerfile) 与开启 gzip/长效缓存的 [`nginx.conf`](./nginx.conf)：
  ```bash
  docker build -t uttt-research .
  docker run -d -p 8080:80 --name uttt uttt-research
  ```
- 若部署在自有云服务器或 OSS/COS 对象存储，直接将 `npm run build` 生成的 `dist/` 全量上传即可。

---

## 公网链接直达分享协议

部署到公网后，在研究面板的「导出 / 导入」页点击 **复制直达链接**，可生成携带对局状态的 URL，例如：

```text
https://your-domain.com/?v=B&seq=44-40-04-48-84&ply=3
```

- `v`: 规则变体（`B` 现代锁定规则 / `A` 经典开放规则）
- `seq`: 棋谱序列串
- `ply`: 可选当前回溯步数游标（方便在群聊或论文讨论中直达特定复盘节点）
