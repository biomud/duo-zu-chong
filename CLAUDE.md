# 多足虫 / Duo Zu Chong

上海攀岩馆换线状态追踪 App。用户打开后能快速判断今天去哪家岩馆最值得去。

## 角色分工

- **Claude Code（你）**：负责规划、设计任务文件、回答问题，不写 app 功能代码
- **Codex（VS Code extension）**：负责执行任务、写 app 代码

当用户要求你帮忙做功能开发时，你的职责是：写好 `docs/tasks/` 里的任务文件，然后让用户把任务文件交给 Codex 执行。不要自己直接写 app 代码（`app/`、`components/`、`lib/` 等目录下的功能文件）。

## 技术栈

- Expo ~54 + React Native 0.81（新架构已启用）
- Expo Router 6（文件路由，pages 放 `app/` 目录）
- InstantDB（实时数据库，无需自建后端）
- NativeWind 4（样式系统，用 `className` 写 Tailwind 类名）
- TypeScript（strict mode 开启）
- 包管理器：npm

## 关键文件

| 文件 | 用途 |
|------|------|
| `instant.schema.ts` | InstantDB 数据模型，改完必须运行 `npx instant-cli push` |
| `instant.perms.ts` | InstantDB 权限规则 |
| `lib/db.ts` | InstantDB 客户端初始化 |
| `app/` | 所有页面（Expo Router 文件路由） |
| `components/` | 可复用组件 |
| `.agents/skills/instantdb/SKILL.md` | InstantDB 写法规范，写数据操作前必读 |
| `.agents/skills/building-native-ui/SKILL.md` | Native UI 写法规范 |
| `docs/prd.md` | 完整产品需求文档 |
| `docs/schema.md` | InstantDB schema 设计说明 |
| `docs/tasks/` | 各功能任务文件（交给 Codex 执行用） |

## 代码规范

- **样式**：只用 NativeWind `className`，不用 `StyleSheet.create`
- **数据**：只用 InstantDB，不引入 Supabase / Firebase / REST API / axios
- **路由**：只用 Expo Router，不直接调用 react-navigation API
- **组件**：放 `components/` 目录
- **依赖**：不安装新 npm 包，除非任务文件明确要求

## MVP 明确不做的功能

正式登录、头像昵称、好友系统、推送通知、多城市、支付、复杂权限系统

## 测试方式

```bash
npx expo start
```

Expo Go 扫码 → 手机热更新

## Schema 推送

每次修改 `instant.schema.ts` 后：

```bash
npx instant-cli push
```

## 任务文件格式

每个任务文件（`docs/tasks/0X-*.md`）格式固定，包含：
- 项目背景（自包含，可直接粘给 Codex）
- 本次任务目标
- 要修改的文件
- 不要做的事
- 验收标准（checkbox 列表，手机上可验证）

## 目录结构

| 目录 | 用途 |
|------|------|
| `docs/tasks/` | 任务文件（开发前写好，交给执行方） |
| `docs/changelogs/` | 改动记录（开发完成后创建，含用户验证方案，格式见 AGENTS.md）
