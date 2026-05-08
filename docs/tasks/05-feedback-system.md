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

## 验收标准

- [ ] 详情页点击"提交换线反馈"弹出 FeedbackModal
- [ ] 选择"正在换线"或"已换好"后，反馈写入 InstantDB（在 dashboard 能看到）
- [ ] 同一 deviceId 在 72 小时内对同一 gym + type 的第二次提交被拒绝（提示 toast）
- [ ] 当 ≥2 个不同 deviceId 提交"已换好"后，该 gym 的 `lastResetDate` 自动变为今天，状态变绿（新鲜期）。**真机测试方式：**用两个不同设备 / 或临时清空 SecureStore 模拟新 deviceId
- [ ] 当 ≥2 个不同 deviceId 提交"正在换线"后，该 gym `resetStatus = 'changing'`，颜色变红（高危期），但 `lastResetDate` 不变
- [ ] 详情页"最近社区反馈"区块能看到刚才提交的反馈，按时间倒序
- [ ] 反馈条目显示相对时间（如"刚刚"、"5 分钟前"）
