# 02 - 写入种子数据

## 改动文件

| 文件 | 操作 |
|------|------|
| `scripts/seed.ts` | 新 |
| `package.json` | 改 |
| `package-lock.json` | 改 |
| `README.md` | 改 |

## 新增依赖

- `tsx` ^4.21.0

## 注意事项

- 种子数据是占位岩馆，不是真实运营数据。
- `scripts/seed.ts` 使用固定 id 和名称做幂等写入，重复运行会更新或跳过，不应创建重复岩馆。
- 脚本需要 `.env` 中存在 `EXPO_PUBLIC_INSTANT_APP_ID` 和 `INSTANT_APP_ADMIN_TOKEN`。

## 用户验证方案

### 1. 验证种子数据写入成功

1. 在电脑上运行 `npm run seed`。
2. 等终端命令结束。
3. 确认终端输出类似 `Seed complete: 5 gyms`。
4. 确认输出里包含状态分布，例如 `fresh`、`half`、`risk` 的数量。
5. 如果命令提示缺少 `.env` 或 token，先补齐对应环境变量后重试。

### 2. 验证重复运行不会创建重复数据

1. 在电脑上再次运行 `npm run seed`。
2. 等终端命令结束。
3. 确认终端仍显示总数为 5 家岩馆。
4. 确认输出出现 `already existed, skipped` 或 `updated`，而不是继续新增更多同名岩馆。

### 3. 用手机验证种子数据能被 App 看到

1. 在电脑上启动 Expo。
2. 手机打开 Expo Go 并进入本项目。
3. 进入首页。
4. 确认能看到占位岩馆列表，例如「默林岩馆」「岩舍上海」「OnTheRocks 攀岩」「VTR 攀岩」「Helo 岩馆」。
5. 检查列表中至少有绿色、黄色、红色三类状态，分别对应新鲜期、半衰期、高危期。
6. 如果手机列表为空，先在电脑上重新运行 `npm run seed`，再回到手机下拉刷新或重启 App。
