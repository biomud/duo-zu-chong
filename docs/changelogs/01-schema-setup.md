# 01 - 定义 InstantDB Schema

## 改动文件

| 文件 | 操作 |
|------|------|
| `instant.schema.ts` | 改 |
| `app/index.tsx` | 改 |
| `docs/schema.md` | 改 |
| `docs/tasks/01-schema-setup.md` | 改 |
| `docs/tasks/02-seed-data.md` | 改 |
| `docs/tasks/03-home-screen.md` | 改 |
| `docs/tasks/04-bottom-sheet-detail.md` | 改 |
| `docs/tasks/05-feedback-system.md` | 改 |
| `docs/tasks/06-checkin-feature.md` | 改 |
| `docs/tasks/07-profile-screen.md` | 改 |
| `docs/tasks/08-map-view.md` | 改 |
| `docs/tasks/09-admin-page.md` | 改 |
| `AGENTS.md` | 改 |

## 新增依赖

无

## 注意事项

- `instant.schema.ts` 已从 demo schema 改为 `gyms`、`feedbacks`、`checkins` 三个 entity。
- 需要筛选或排序的字段已加索引：`gyms.name`，`feedbacks.gymId/deviceId/createdAt`，`checkins.gymId/deviceId/createdAt`。
- Schema 改动需要推送到 InstantDB 云端后才会对真实 App 生效。

## 用户验证方案

### 1. 验证 App 可以正常打开

1. 在电脑上按项目常规方式启动 Expo（本任务 Codex 不启动 Metro）。
2. 手机打开 Expo Go。
3. 扫描终端或 Expo Dev Tools 里的二维码。
4. 等 App 加载完成。
5. 确认页面能正常显示，不出现红屏报错。
6. 确认首页不再显示 InstantDB 模板的颜色选择器 demo。

### 2. 验证占位首页

1. 保持手机上的 App 打开。
2. 查看首屏内容。
3. 应看到一个非常简单的占位页面，核心文字为「多足虫」。
4. 页面不需要有列表、tab、地图或交互；这些是后续任务实现。

### 3. 验证数据模型已可用于后续任务

1. 打开手机浏览器，进入 InstantDB Dashboard。
2. 进入本项目对应的 Instant App。
3. 查看 schema 或 explorer 中的 namespace。
4. 确认能看到 `gyms`、`feedbacks`、`checkins`。
5. 确认旧 demo 的 `colors` namespace 不再作为本项目主要数据模型使用。
