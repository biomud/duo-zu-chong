# Task 04: Bottom Sheet + 独立详情页

> 依赖：Task 03（首页列表已能显示岩馆）

## 目标
/q
实现统一的"岩馆 bottom sheet"组件（首页和打卡 tab 共用），以及独立的岩馆详情页。本任务**只做 UI 与导航**，反馈和打卡的具体功能在后续任务实现。

## 要做的

### 1. Bottom Sheet 组件

新建 `components/GymBottomSheet.tsx`：

UI 自上而下：
- 岩馆名（大字）
- 大颜色图标（圆形，对应状态色）
- 状态术语（如"高危期"）
- 状态描述小字（参考 `docs/prd.md` 文案表）
- 距上次换线时间（如"约 5 周"，`formatDuration(days)` 输出"约 X 天"/"约 X 周"/"约 X 个月"）
- 占位 tab：写一个 disabled 风格的"换线情报"按钮（点击不做任何事，UI 占位）
- 大按钮"我来磕线了"（点击 → 跳转 `app/checkin/[gymId].tsx`，本任务暂时跳到一个占位页）
- 打卡记录条目："打卡记录：X 次"（用 `db.useQuery` 查 checkins where gymId=xxx，count 即可）
- 底部按钮"查看详情"（→ 跳 `app/gym/[id].tsx`）

实现方式：用 React Native 的 `Modal`，从下方滑入，半透明背景遮罩。**不要用第三方 bottom sheet 库**，原生 Modal 足够。

Props：
```ts
interface Props {
  gym: GymWithCheckinCount | null; // null 时不显示
  onClose: () => void;
}
```

### 2. 修改首页

- 列表项点击不再 `console.log`，而是 setState 选中的 gym → 触发 bottom sheet 显示
- 引入 `<GymBottomSheet />` 在页面根部

### 3. 独立详情页

新建 `app/gym/[id].tsx`：

UI（垂直滚动）：
- 顶部：岩馆名、区域
- 状态卡片（大颜色图标 + 状态术语 + 描述）
- 信息列表：
  - 地址
  - 电话（点击调起 `Linking.openURL('tel:xxx')`）
  - 官方链接（点击调起 `Linking.openURL(url)`）
  - 上次换线日期 + 距今天数
- "最近社区反馈"区块：暂时显示"暂无反馈"占位（Task 05 填充）
- 底部固定两个按钮："提交换线反馈"、"我来磕线了"（本任务跳占位页）

### 4. 占位打卡页面

新建 `app/checkin/[gymId].tsx`：
- 显示"打卡占位 - gymId: xxx"
- 一个"返回"按钮
- Task 06 实现真正功能

### 5. 工具函数

在 `lib/gymStatus.ts` 加：
```ts
export function getStatusDescription(status: GymStatus): string
// 新鲜期：刚换线不久，线路新鲜，值得来磕
// 半衰期：线路状态适中，热门线可能已被磕开
// 高危期：已经过去很久，换线概率高，建议查看公众号

export function formatDuration(days: number): string
// 7 → "约 1 周", 35 → "约 5 周", 70 → "约 2 个月"
```

## 不要做

- 不要实现真正的反馈提交（Task 05）
- 不要实现真正的 GPS 打卡（Task 06）
- 不要做"换线情报"tab 的功能（占位即可）
- 不要安装第三方 bottom sheet 库（用 React Native 原生 Modal）

## 验收标准（Codex 自检）

- [ ] 文件存在：`components/GymBottomSheet.tsx`、`app/gym/[id].tsx`、`app/checkin/[gymId].tsx`
- [ ] `lib/gymStatus.ts` 新增 `getStatusDescription` 与 `formatDuration` 导出
- [ ] `npx tsc --noEmit` 无报错
- [ ] Bottom sheet 用 React Native 原生 `Modal` 实现，未引入第三方库
- [ ] 详情页电话/链接用 `Linking.openURL` 调用

## 不要做的验证

- ❌ 不要运行 `npx expo start`
- ❌ 不要试图模拟点击或截屏

## 用户手动验证清单

- [ ] 点击首页岩馆 → bottom sheet 弹出
- [ ] 信息齐全（名字、颜色图标、术语、距上次换线）
- [ ] 我来磕线了 / 查看详情 跳转正确
- [ ] 详情页电话能调起拨号、链接能开浏览器
- [ ] Bottom sheet 点击空白能关闭

## 完成后给用户的话

报告改了哪些文件、tsc 通过。停止。
