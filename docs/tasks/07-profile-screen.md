# Task 07: 多足虫成长页

> 依赖：Task 06（打卡功能已完成，能产生 checkins 数据）

## 目标

把占位的"多足虫"tab 替换为完整的成长统计页面：总打卡次数、本月次数、最常去岩馆、ASCII 多足虫图案、等级。

## 要做的

### 1. 多足虫页面（`app/(tabs)/profile.tsx`）

UI 自上而下：

**Section 1 - ASCII 多足虫**
- 居中显示 ASCII 图案
- 每条腿对应 1 次打卡
- 0-4 次：很短的虫（如 `(0)/\` ）
- 5-14 次：中等长度
- 15-29 次：长虫
- 30+ 次：超长虫
- 实现简单即可，用字符 `/` `\` 拼接腿；身体段数随次数增长但有上限（避免溢出）
- 字体用 monospace（项目里已有 `SpaceMono`）

ASCII 设计示例（参考，你可以微调）：
```
   ___
  (0,0)
  /|||\
   |||
   ^^^
```
腿的数量随打卡次数动态变化。

**Section 2 - 等级卡片**
- 显示当前等级名（基于次数）：
  - 0–4：小虫
  - 5–14：多足虫
  - 15–29：岩壁爬行者
  - 30+：上海岩馆地头蛇
- 显示进度条：到下一等级还差 X 次
- 30+ 之后不显示进度条

**Section 3 - 数据卡片（横向 3 个）**
- 总打卡次数
- 本月打卡次数（用 createdAt 过滤当前月）
- 最常去岩馆（统计 gymId 出现次数，取 top 1，显示岩馆名 + "X 次"）

**Section 4 - 体感分布**
- 横向条形图（不需要图表库，用 Tailwind 宽度比例的 `<View>` 实现）
- 三色条：hard（红）、normal（蓝）、soft（绿）
- 显示百分比

**Section 5 - 最近打卡列表**
- 倒序展示最近 5 次打卡
- 岩馆名 + 相对时间 + 体感 chip + GPS 验证图标

### 2. 工具函数

新建 `lib/levels.ts`：

```ts
export type Level = '小虫' | '多足虫' | '岩壁爬行者' | '上海岩馆地头蛇';

export function getLevel(count: number): Level
export function getNextLevelThreshold(count: number): number | null  // null 表示已最高
export function progressToNextLevel(count: number): { current: number; target: number; percent: number } | null
```

新建 `lib/asciiBug.ts`：
```ts
export function renderBug(legs: number): string  // 返回多行 ASCII 字符串
```

### 3. 数据查询

页面里：
```ts
const deviceId = useDeviceId(); // 自定义 hook 包装 getDeviceId()，返回 state
const { data } = db.useQuery({ checkins: { $: { where: { deviceId } } } });
```

新建 `hooks/useDeviceId.ts`：
```ts
export function useDeviceId(): string | null
// 内部用 useEffect 调 getDeviceId() 并 setState
```

## 不要做

- 不要安装图表库（用 View + 宽度做简单条形图）
- 不要做用户自定义虫子颜色 / 名字
- 不要做朋友 / 排行榜

## 验收标准（Codex 自检）

- [ ] 文件存在：`lib/levels.ts`、`lib/asciiBug.ts`、`hooks/useDeviceId.ts`、更新后的 `app/(tabs)/profile.tsx`
- [ ] `npx tsc --noEmit` 无报错
- [ ] 等级阈值（0/5/15/30）写在 `lib/levels.ts` 里
- [ ] ASCII 虫腿数函数随次数变化，且最大长度有上限避免溢出
- [ ] 没有引入图表库（条形图用 View + 宽度比例）

## 不要做的验证

- ❌ 不要运行 `npx expo start`
- ❌ 不要往数据库塞 fake checkins 来测试

## 用户手动验证清单

- [ ] 多足虫页 ASCII 显示正常，腿数随打卡数变化
- [ ] 等级名 + 进度条数值正确
- [ ] 三个数据卡片数字正确
- [ ] 体感分布比例正确

## 完成后给用户的话

报告改了哪些文件、tsc 通过。停止。

## 改动记录

- **日期**: 2026-05-08
- **改动文件**: `lib/levels.ts`(新), `lib/asciiBug.ts`(新), `hooks/useDeviceId.ts`(新), `app/(tabs)/profile.tsx`(改), `docs/changelogs/07-profile-screen.md`(新)
- **新增依赖**: 无
- **注意事项**: 统计仅基于当前设备 `deviceId`；ASCII 最多显示 32 条腿避免溢出；未运行 Expo/GPS/交互验证

> 详细验证方案见 `docs/changelogs/07-profile-screen.md`
