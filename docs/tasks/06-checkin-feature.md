# Task 06: 打卡 Tab + GPS 验证 + 完整打卡流程

> 依赖：Task 04（bottom sheet 与占位打卡页已存在）、Task 05（deviceId 工具已实现）

## 目标

把占位的"打卡 tab"和"打卡占位页"替换为完整功能：附近岩馆列表 + 历史记录 + GPS 验证 + 体感选择 + 写入 checkins。

## 要做的

### 1. 安装定位包

```bash
npx expo install expo-location
```

并在 `app.json` 的 `expo.plugins` 加：
```json
["expo-location", { "locationWhenInUsePermission": "需要定位来验证你是否在岩馆现场" }]
```

### 2. 定位工具

新建 `lib/location.ts`：

```ts
export interface UserLocation {
  latitude: number;
  longitude: number;
}

export async function getUserLocation(): Promise<UserLocation | null>
// 请求权限 → 获取当前位置；权限被拒或失败返回 null

export function distanceMeters(
  a: { latitude: number; longitude: number },
  b: { latitude: number; longitude: number }
): number
// 用 Haversine 公式计算米
```

### 3. 打卡 Tab 页（`app/(tabs)/checkin.tsx`）

UI 自上而下：
- 标题"打卡"
- "附近岩馆"区块：
  - 启动时调用 `getUserLocation()`
  - 拿到位置后，用 `db.useQuery({ gyms: {} })` 拉所有岩馆，前端按距离排序，取前 5 家
  - 每条显示：状态色点 + 名称 + 距离（如"320 m" / "1.2 km"）
  - 定位失败 → 显示所有岩馆，按字母排序，提示"无法获取位置，按名称排序"
  - 点击 → 打开 GymBottomSheet（沿用 Task 04 组件）
- "历史记录"区块：
  - 用 `db.useQuery` 查 `checkins where deviceId = currentDeviceId`，按时间倒序
  - 每条显示：岩馆名 + 相对时间 + 体感标签（hard/normal/soft 用不同颜色 chip）
  - 显示 GPS 验证图标（✓ 表示 gpsVerified=true）

### 4. 打卡流程页（`app/checkin/[gymId].tsx`，替换 Task 04 占位）

完整流程：

**Step 1 - 进入页面：**
- 显示"正在获取定位..."loading
- 调用 `getUserLocation()`

**Step 2 - 距离判定：**
- 拿到 user location 后，从 InstantDB 查询该 gym（用路由参数 gymId）
- 计算 `distanceMeters(userLocation, gymLocation)`
- `< 150 米` → 显示绿色对勾 + "已确认你在 [岩馆名]"，`gpsVerified = true`
- `≥ 150 米` 或定位失败 → 显示警告 + "无法验证位置 (距离 XXX m)" + 一个手动确认按钮"我确实在现场"，`gpsVerified = false`

**Step 3 - 体感选择：**
- 三个大按钮：💪 hard / 👍 normal / 😅 soft
- 点击其中一个

**Step 4 - 写入数据：**
- `db.transact` 写入 checkins 记录：
  ```
  gymId, deviceId, createdAt: Date.now(), gpsVerified, distanceMeters, feel
  ```
- 跳到成功页：显示"打卡成功！+1 条腿"，按钮"返回"

### 5. 错误处理

- 定位权限被拒：显示"需要定位权限才能打卡，去设置开启"按钮（用 `Linking.openSettings()`）
- 数据库写入失败：toast 提示，按钮可重试

## 不要做

- 不要修改多足虫页（Task 07）
- 不要做体感数据的统计展示（Task 07 处理）
- 不要让用户改打卡时间（默认当前时间）

## 验收标准（Codex 自检）

- [ ] 文件存在：`lib/location.ts`、更新后的 `app/(tabs)/checkin.tsx` 和 `app/checkin/[gymId].tsx`
- [ ] `expo-location` 已通过 `npx expo install` 安装
- [ ] `app.json` 添加了 `expo-location` plugin 配置
- [ ] `npx tsc --noEmit` 无报错
- [ ] Haversine 距离计算函数实现正确
- [ ] 150 米阈值与 GPS 失败 fallback 逻辑都在代码里

## 不要做的验证

- ❌ 不要运行 `npx expo start`
- ❌ 不要尝试模拟 GPS 位置

## 用户手动验证清单

- [ ] 打卡 tab 看到附近岩馆 + 历史记录
- [ ] 选岩馆 → bottom sheet → 我来磕线了 → 进入打卡流程页
- [ ] 距离过远时显示手动确认按钮
- [ ] 选完体感后能成功打卡，历史里出现新条目
- [ ] 拒绝定位权限不崩溃

## 完成后给用户的话

报告改了哪些文件、装了哪些包、tsc 通过。停止。

## 改动记录

- **日期**: 2026-05-08
- **改动文件**: `lib/location.ts`(新), `app/(tabs)/checkin.tsx`(改), `app/checkin/[gymId].tsx`(改), `app.json`(改), `package.json`(改), `package-lock.json`(改), `docs/changelogs/06-checkin-feature.md`(新)
- **新增依赖**: `expo-location` `~19.0.8`
- **注意事项**: 150 米内自动 GPS 验证；超距/定位失败可手动确认；未运行 Expo/GPS 交互验证

> 详细验证方案见 `docs/changelogs/06-checkin-feature.md`
