# InstantDB Schema 设计

> 对应文件：`instant.schema.ts`
> 修改后运行：`npx instant-cli push`

---

## Entities（数据表）

### `gyms` — 岩馆

| 字段 | 类型 | 说明 |
|------|------|------|
| `name` | string | 岩馆名称 |
| `district` | string | 区域，如"徐汇"、"浦东" |
| `address` | string | 详细地址 |
| `phone` | string | 电话（可选） |
| `officialLink` | string | 公众号 / 官方链接 |
| `latitude` | number | 纬度 |
| `longitude` | number | 经度 |
| `lastResetDate` | string | 上次换线日期，ISO 格式 "YYYY-MM-DD" |
| `resetStatus` | string | `"normal"` \| `"changing"` \| `"unknown"` |

索引：`name`（唯一），`district`

---

### `feedbacks` — 社区反馈

| 字段 | 类型 | 说明 |
|------|------|------|
| `gymId` | string | 关联岩馆 id |
| `deviceId` | string | 匿名设备 id |
| `type` | string | `"changing"` \| `"completed"` |
| `createdAt` | number | 提交时间戳（毫秒） |

索引：`gymId`，`deviceId`，`createdAt`

---

### `checkins` — 打卡记录

| 字段 | 类型 | 说明 |
|------|------|------|
| `gymId` | string | 关联岩馆 id |
| `deviceId` | string | 匿名设备 id |
| `createdAt` | number | 打卡时间戳（毫秒） |
| `gpsVerified` | boolean | GPS 距离验证是否通过 |
| `distanceMeters` | number | 打卡时距岩馆距离（米），-1 表示定位失败 |
| `feel` | string | `"hard"` \| `"normal"` \| `"soft"` |

索引：`gymId`，`deviceId`，`createdAt`

---

## Links（关联关系）

| 关联名 | 说明 |
|--------|------|
| `gymFeedbacks` | gym → feedbacks，一对多 |
| `gymCheckins` | gym → checkins，一对多 |

---

## 状态颜色计算逻辑（前端）

```ts
function getGymStatus(gym: Gym): 'green' | 'yellow' | 'red' {
  if (gym.resetStatus === 'changing') return 'red';
  const days = daysSince(gym.lastResetDate);
  if (days <= 13) return 'green';
  if (days <= 24) return 'yellow';
  return 'red';
}
```

## 反馈聚合逻辑（前端，72 小时窗口）

```
now - 72h 之内的 feedbacks：
  - type = 'changing' 且 distinct deviceId ≥ 2 → resetStatus = 'changing'
  - type = 'completed' 且 distinct deviceId ≥ 2 → lastResetDate = today, resetStatus = 'normal'
  - 两种都满足 → 取 createdAt 最新的那条对应的 type 优先
```

## deviceId 生成

```ts
// lib/deviceId.ts
import * as SecureStore from 'expo-secure-store';
import { randomUUID } from 'expo-crypto';

export async function getDeviceId(): Promise<string> {
  let id = await SecureStore.getItemAsync('deviceId');
  if (!id) {
    id = randomUUID();
    await SecureStore.setItemAsync('deviceId', id);
  }
  return id;
}
```

依赖：`expo-secure-store`（已在 Expo 默认包中），`expo-crypto`（需安装）
