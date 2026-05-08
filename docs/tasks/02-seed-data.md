# Task 02: 写入种子数据

> 依赖：Task 01 已完成（schema 已 push 到云端）

## 目标

往 InstantDB 写入 3-5 家**占位**岩馆数据，覆盖三种状态颜色（新鲜期/半衰期/高危期），方便后续 UI 开发时有数据可看。

## 要做的

1. 在项目根目录新建 `scripts/seed.ts`（如果 `scripts/` 已有内容则只新建文件）
2. 该脚本使用 `@instantdb/admin`（已在 dependencies 中）连接数据库
3. 从 `.env` 读取 `EXPO_PUBLIC_INSTANT_APP_ID` 和 `INSTANT_APP_ADMIN_TOKEN`
4. 写入 3-5 家占位岩馆：
   - 名称用占位（如 "默林岩馆"、"岩舍上海"、"OnTheRocks 攀岩"、"VTR 攀岩"、"Helo 岩馆"）
   - 区域：在徐汇/浦东/静安/长宁/闵行里随机选
   - 经纬度：在上海市内（lat 31.0–31.4，lng 121.3–121.7）随机生成
   - `lastResetDate`：故意覆盖三种状态
     - 1 家：今天往前 5 天（新鲜期）
     - 1 家：今天往前 18 天（半衰期）
     - 1 家：今天往前 35 天（高危期）
     - 其余可自由分布
   - `resetStatus`：默认 `'normal'`
   - 其他字段（地址、电话、官方链接）写合理占位
5. 在 `package.json` 的 `scripts` 里加一条：
   ```json
   "seed": "tsx scripts/seed.ts"
   ```
   如果 `tsx` 不在依赖里，运行 `npx expo install tsx` 安装

## 不要做

- 不要写真实岩馆数据（用户后续会替换）
- 不要修改 `instant.schema.ts`
- 不要修改 `app/` 下任何文件
- 不要写入 `feedbacks` 或 `checkins` 数据（保持空，后续真实使用产生）

## 验收标准（Codex 自检）

- [ ] `scripts/seed.ts` 文件存在
- [ ] 运行 `npm run seed`：终端无报错，打印写入的岩馆数量与状态分布（如"3 fresh, 1 half, 1 risk"）
- [ ] 再运行一次 `npm run seed`：脚本幂等，输出"已存在，跳过"或"更新"，不创建重复 gym
- [ ] `npx tsc --noEmit` 无报错

## 不要做的验证

- ❌ 不要运行 `npx expo start`
- ❌ 不要尝试登录 InstantDB Dashboard 验证

## 完成后给用户的话

简短报告：脚本运行成功，写入了 N 条 gym 记录，状态分布如何。等用户去 dashboard 查看或进入下一任务。
