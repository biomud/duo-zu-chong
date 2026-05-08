# Task 01: 定义 InstantDB Schema

---

## 项目背景（给 AI 的上下文）

这是一个叫"多足虫"的 Expo + React Native app，追踪上海攀岩馆换线状态。

技术栈：
- Expo ~54 + React Native 0.81
- Expo Router 6（文件路由）
- InstantDB（实时数据库）
- NativeWind 4（样式，用 `className`）
- TypeScript strict mode

关键文件：
- `instant.schema.ts` — InstantDB 数据模型（本任务修改此文件）
- `lib/db.ts` — InstantDB 客户端，需要同步更新类型

---

## 本次任务目标

修改 `instant.schema.ts`，定义 app 所需的完整数据模型，然后推送到 InstantDB 云端。

---

## 要修改的文件

1. `instant.schema.ts` — 替换默认的 demo schema
2. `lib/db.ts` — 确保 schema 导入正确，类型对齐

---

## Schema 要求

### Entities

**`gyms`（岩馆）**
```
name: string          // 岩馆名称
district: string      // 区域（徐汇、浦东等）
address: string       // 详细地址
phone: string         // 电话（可选）
officialLink: string  // 公众号/官方链接
latitude: number      // 纬度
longitude: number     // 经度
lastResetDate: string // 上次换线日期，格式 "YYYY-MM-DD"
resetStatus: string   // "normal" | "changing" | "unknown"
```

索引：`name`

**`feedbacks`（社区反馈）**
```
gymId: string      // 关联岩馆 id
deviceId: string   // 匿名设备 id
type: string       // "changing" | "completed"
createdAt: number  // 提交时间戳（毫秒）
```

索引：`gymId`，`deviceId`，`createdAt`

**`checkins`（打卡记录）**
```
gymId: string          // 关联岩馆 id
deviceId: string       // 匿名设备 id
createdAt: number      // 时间戳（毫秒）
gpsVerified: boolean   // GPS 验证是否通过
distanceMeters: number // 距岩馆距离（米），-1 表示定位失败
feel: string           // "hard" | "normal" | "soft"
```

索引：`gymId`，`deviceId`，`createdAt`

### Links（关联）

```
gymFeedbacks: gym has many feedbacks (gymId)
gymCheckins:  gym has many checkins  (gymId)
```

---

## 不要做

- 不要修改 `app/` 目录下的任何文件
- 不要引入新的 npm 依赖
- 不要修改 `instant.perms.ts`
- 不要删除 `.env` 文件

---

## 执行步骤

1. 修改 `instant.schema.ts`
2. 修改 `lib/db.ts` 确保类型对齐
3. 运行 `npx instant-cli push` 推送 schema

---

## 验收标准

- [ ] `instant.schema.ts` 包含 `gyms`、`feedbacks`、`checkins` 三个 entity
- [ ] 每个 entity 的字段和索引与上方要求一致
- [ ] `lib/db.ts` 能正确 import schema 且没有 TypeScript 报错
- [ ] 运行 `npx instant-cli push` 后终端显示成功（无报错）
- [ ] 运行 `npx expo start` 后 app 正常启动（不崩溃）
