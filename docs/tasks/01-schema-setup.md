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

1. `instant.schema.ts` — 替换默认的 demo schema（删掉 `colors` entity）
2. `app/index.tsx` — 因旧 demo 页面引用 `colors`，删除 demo 内容，改为最简占位（一个 `<Text>多足虫</Text>`），Task 03 会重写整个首页
3. `lib/db.ts` — 通常无需改动（schema 类型自动推断），如有 import 报错才改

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

## 验收标准（Codex 自检）

- [ ] `instant.schema.ts` 包含 `gyms`、`feedbacks`、`checkins` 三个 entity，字段与索引符合上方要求
- [ ] 运行 `npx tsc --noEmit` 无任何报错
- [ ] 运行 `npx instant-cli push --yes` 输出包含 "Schema updated"

## 不要做的验证

- ❌ 不要运行 `npx expo start`（交互式进程，会卡住）
- ❌ 不要在手机上测试（用户手动做）

## 完成后给用户的话

简短报告：改了哪些文件、tsc 通过、schema push 成功。然后停止，等用户在手机上用 Expo Go 验证。
