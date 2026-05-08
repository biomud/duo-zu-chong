# Task 09: 管理员页面

> 依赖：Task 01（schema）；其他任务并不强依赖

## 目标

实现一个**隐藏路由 `/admin`**，方便维护人员手动管理岩馆数据（新增/编辑/删除/改 lastResetDate）。MVP 阶段不做权限验证，页面可以很丑。

## 要做的

### 1. Admin 主页（`app/admin/index.tsx`）

> 不要把 `admin` 放在 `(tabs)` 目录下——保持隐藏，不在 tab bar 里出现

UI：
- 顶部按钮"+ 新增岩馆"（→ `/admin/new`）
- 列表展示所有岩馆，每条：
  - 名称、区域、状态色点
  - `lastResetDate`（可点击编辑）
  - "编辑"按钮 → `/admin/[id]`
  - "删除"按钮（弹确认 Alert，确认后 `db.transact(tx.gyms[id].delete())`）
- 底部"最近反馈"区块：列出最近 20 条 feedbacks，显示岩馆名 + 类型 + 时间，便于查作弊

### 2. 编辑/新增页（`app/admin/[id].tsx` 与 `app/admin/new.tsx`）

可以共用一个表单组件 `components/AdminGymForm.tsx`：

字段（全部可编辑）：
- 名称（必填）
- 区域
- 地址
- 电话
- 官方链接
- 经度 / 纬度（两个 number input）
- `lastResetDate`（用 date picker 或简单 text input "YYYY-MM-DD"）
- `resetStatus`（三选一：normal / changing / unknown）

底部"保存"按钮：
- 新增 → `db.transact(tx.gyms[id()].update({...}))`，`id()` 用 InstantDB 提供的 id 工具
- 编辑 → `db.transact(tx.gyms[gymId].update({...}))`

### 3. 进入 Admin 的方式

不在 UI 里加任何明显入口。用户通过手动输入 URL 进：
- 在 Expo Go 里：摇晃手机打开 dev menu → "Open from URL" → 输 `exp://.../admin`
- 或在多足虫 tab 顶部加一个**长按 logo 5 次进 admin** 的隐藏入口（可选实现）

任务文件里要求：在 `app/(tabs)/profile.tsx` 顶部标题区加一个**长按 1.5 秒进 admin** 的隐藏入口（用 `Pressable` 的 `onLongPress`，路由 `router.push('/admin')`）。

### 4. 数据加载与保存

- 用 `db.useQuery({ gyms: {} })` 拉所有岩馆
- 写入用 `db.transact(tx.gyms[id].update({...}))`
- 删除用 `db.transact(tx.gyms[id].delete())`

## 不要做

- 不要做 admin 鉴权 / 密码（MVP 阶段隐藏即可）
- 不要在底部 tab bar 里露出 admin 入口
- 不要做批量导入 / 导出
- 不要做岩馆图片上传

## 验收标准（Codex 自检）

- [ ] 文件存在：`app/admin/index.tsx`、`app/admin/[id].tsx`、`app/admin/new.tsx`、`components/AdminGymForm.tsx`
- [ ] `npx tsc --noEmit` 无报错
- [ ] admin 路由不在 `(tabs)` 目录下（保证不出现在 tab bar）
- [ ] 多足虫页标题加了 onLongPress（1500ms）跳转 `/admin`
- [ ] 删除操作有 Alert.alert 二次确认

## 不要做的验证

- ❌ 不要运行 `npx expo start`
- ❌ 不要操作真实数据库进行端到端验证

## 用户手动验证清单

- [ ] 长按多足虫标题进 admin
- [ ] 新增/编辑/删除岩馆生效
- [ ] 改 lastResetDate 后首页颜色变化正确
- [ ] 最近反馈区显示历史

## 完成后给用户的话

报告改了哪些文件、tsc 通过。停止。
