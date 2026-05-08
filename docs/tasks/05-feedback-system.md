# Task 05: 社区反馈系统

> 依赖：Task 04（详情页已有"提交换线反馈"按钮占位）

## 目标

实现两类反馈（"正在换线" / "已换好"）的提交、72 小时频率限制、以及聚合规则触发岩馆状态自动更新。同时在岩馆详情页展示最近反馈历史。

## 要做的

### 1. deviceId 工具

新建 `lib/deviceId.ts`：

```ts
import * as SecureStore from 'expo-secure-store';
import { randomUUID } from 'expo-crypto';

let cachedId: string | null = null;

export async function getDeviceId(): Promise<string> {
  if (cachedId) return cachedId;
  let id = await SecureStore.getItemAsync('deviceId');
  if (!id) {
    id = randomUUID();
    await SecureStore.setItemAsync('deviceId', id);
  }
  cachedId = id;
  return id;
}
```

需要安装：
```bash
npx expo install expo-secure-store expo-crypto
```

### 2. 反馈提交弹窗

新建 `components/FeedbackModal.tsx`：

UI：
- Modal 居中显示
- 标题："反馈 [岩馆名] 的换线状态"
- 两个大按钮：
  - 🔧 正在换线
  - ✅ 已换好
- 取消按钮
- 提交后显示 toast："反馈成功，感谢！"

提交逻辑：
1. 检查当前 deviceId 在该 gym + type 的过去 72 小时内是否已提交过 → 是则提示"24 小时内已反馈过此状态"并禁止提交
2. 通过 `db.transact` 写入 `feedbacks` 表
3. 写入后立即触发**聚合检查**（见下）
4. 关闭弹窗

### 3. 聚合规则实现

新建 `lib/feedbackAggregation.ts`：

```ts
export async function checkAndApplyAggregation(gymId: string): Promise<void>
```

逻辑：
1. 查询过去 72 小时内该 gym 的所有 feedbacks
2. 分别统计 `type === 'changing'` 和 `type === 'completed'` 的 distinct deviceId 数量
3. **条件 A**：`completed` distinct ≥ 2 且其最新 createdAt 比 `changing` 更晚（或 changing < 2）
   → `db.transact` 更新该 gym：`lastResetDate = today (YYYY-MM-DD)`，`resetStatus = 'normal'`
4. **条件 B**：`changing` distinct ≥ 2 且其最新 createdAt 比 `completed` 更晚（或 completed < 2）
   → `db.transact` 更新该 gym：`resetStatus = 'changing'`（不改 lastResetDate）
5. 都不满足 → 不动

> 注意：MVP 阶段聚合在客户端做。生产环境应该在服务端做防作弊，MVP 先这样。

### 4. 接入详情页与 bottom sheet

- 详情页"提交换线反馈"按钮 → 打开 `<FeedbackModal />`
- 在详情页"最近社区反馈"区块用 `db.useQuery` 拉取该 gym 过去 7 天的 feedbacks，按时间倒序最多显示 10 条
  - 每条显示：图标（🔧/✅）+ 类型文字 + 相对时间（如"3 小时前"）
  - 不展示 deviceId

### 5. 时间格式化工具

在 `lib/gymStatus.ts` 加（或新建 `lib/time.ts`）：

```ts
export function relativeTime(timestamp: number): string
// "刚刚" / "X 分钟前" / "X 小时前" / "昨天" / "X 天前" / "YYYY-MM-DD"
```

## 不要做

- 不要实现服务端聚合（MVP 客户端做）
- 不要展示 deviceId 给用户
- 不要让用户能撤销反馈（72 小时锁死）
- 不要安装其他依赖（除了 expo-secure-store 和 expo-crypto）

## 验收标准（Codex 自检）

- [ ] 文件存在：`lib/deviceId.ts`、`components/FeedbackModal.tsx`、`lib/feedbackAggregation.ts`
- [ ] `expo-secure-store` 与 `expo-crypto` 已通过 `npx expo install` 安装并出现在 `package.json`
- [ ] `npx tsc --noEmit` 无报错
- [ ] 72 小时频率限制逻辑写在代码里（注释或函数名清晰）
- [ ] 聚合规则代码包含 distinct deviceId 计数（≥2 阈值）

## 不要做的验证

- ❌ 不要运行 `npx expo start`
- ❌ 不要往数据库写测试反馈来"验证"（污染数据）

## 用户手动验证清单

- [ ] 提交反馈成功，dashboard 能看到记录
- [ ] 72 小时内第二次提交同 gym+type 被拒绝
- [ ] 用第二台设备（或重装清空 SecureStore）提交"已换好" → 该 gym 变绿
- [ ] 反馈历史按时间倒序展示

## 完成后给用户的话

报告改了哪些文件、装了哪些包、tsc 通过。停止。

## 改动记录

- **日期**: 2026-05-08
- **改动文件**: `components/FeedbackModal.tsx`(新), `lib/deviceId.ts`(新), `lib/feedbackAggregation.ts`(新), `app/gym/[id].tsx`(改), `lib/gymStatus.ts`(改)
- **新增依赖**: `expo-secure-store`, `expo-crypto`
- **注意事项**: 聚合在客户端执行；换设备/重装会换 deviceId 导致频率限制重置

> 详细验证方案见 `docs/changelogs/05-feedback-system.md`
