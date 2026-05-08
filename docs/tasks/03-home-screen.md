# Task 03: 首页 — 列表 + 搜索 + 筛选

> 依赖：Task 01 (schema)、Task 02 (种子数据)
> 本任务 **不实现地图**（地图在 Task 08）

## 目标

把示例首页（颜色选择器 demo）替换为多足虫真正的首页：搜索栏 + 状态筛选 + 岩馆列表。建立 3 tabs 的整体路由结构。

## 要做的

### 1. 建立 Tab 路由结构

- 新建 `app/(tabs)/_layout.tsx`，定义底部 3 tabs：
  - `index.tsx` → 首页
  - `checkin.tsx` → 打卡（本任务只放占位空白页 + 标题）
  - `profile.tsx` → 多足虫（本任务只放占位空白页 + 标题）
- 把现有 `app/index.tsx` 内容**删除**（或改为重定向到 `(tabs)`）
- Tab icon 用 `@expo/vector-icons`（已安装），合理选择

### 2. 首页内容（`app/(tabs)/index.tsx`）

UI 结构（自上而下）：

1. **顶部搜索栏**：用 `TextInput` 实现，placeholder "搜索岩馆"
2. **筛选行**：
   - 三个圆形按钮，分别代表 🟢🟡🔴（新鲜期/半衰期/高危期）
   - 多选（点击切换激活/未激活）
   - 默认全部激活
   - 右侧一个"列表 ↔ 地图"切换按钮（**本任务先做 UI，地图视图占位空白页**，Task 08 再实现）
3. **岩馆列表**：用 `FlatList`，每条卡片显示：
   - 状态色点（左侧）
   - 岩馆名（粗体）
   - 区域 + 距上次换线天数 + 状态术语（小字）
   - 点击 → 暂时只 `console.log(gym.id)`（bottom sheet 在 Task 04 实现）

### 3. 状态计算工具函数

- 新建 `lib/gymStatus.ts`，导出：
  ```ts
  export type GymStatus = 'fresh' | 'half' | 'risk'; // 新鲜期/半衰期/高危期
  export function getGymStatus(gym: { lastResetDate: string; resetStatus: string }): GymStatus
  export function getStatusLabel(status: GymStatus): string  // "新鲜期" | "半衰期" | "高危期"
  export function getStatusColor(status: GymStatus): string  // tailwind class 或 hex
  export function daysSinceReset(lastResetDate: string): number
  ```
- 规则参考 `docs/prd.md`

## 数据查询

用 InstantDB 的 `db.useQuery({ gyms: {} })` 拉取所有岩馆。
搜索和筛选**在前端做**（用 useMemo 过滤），不需要服务端 query 参数。

## 不要做

- 不要实现地图（Task 08）
- 不要实现 bottom sheet（Task 04）
- 不要实现打卡逻辑（Task 06）
- 不要实现反馈提交（Task 05）
- 不要安装新依赖（@expo/vector-icons 已有）

## 验收标准（Codex 自检）

- [ ] 文件结构正确：`app/(tabs)/_layout.tsx`、`app/(tabs)/index.tsx`、`app/(tabs)/checkin.tsx`、`app/(tabs)/profile.tsx`、`lib/gymStatus.ts` 均存在
- [ ] `npx tsc --noEmit` 无报错
- [ ] 首页代码用 `db.useQuery({ gyms: {} })` 拉数据
- [ ] 状态颜色和术语用 `lib/gymStatus.ts` 工具函数计算
- [ ] 占位的"地图视图"是一个简单 `<Text>地图占位</Text>`，不报错

## 不要做的验证

- ❌ 不要运行 `npx expo start`
- ❌ 不要用任何方式启动 Metro bundler / 截屏 / 模拟器测试

## 用户手动验证清单（Codex 不用做）

> 这部分给用户参考，不是 Codex 的任务

- [ ] 手机扫码：底部 3 个 tab 显示正确
- [ ] 首页岩馆列表显示正确，颜色对应状态
- [ ] 搜索/筛选/视图切换交互正常

## 完成后给用户的话

简短报告：改了哪些文件、tsc 通过。停止，等用户手机验证。
