# Task 10: UI 视觉系统重设计

## 目标

把现有页面从同质白卡列表，重做为更适合“今天去哪家岩馆磕线”的决策型界面。重点突出首页推荐、打卡主流程、岩馆状态判断和“我来磕线了”主行动。

## 要做的

- 建立统一 UI primitives 和视觉 token。
- 重做首页的信息层级：今日推荐、状态筛选、列表/地图切换。
- 重做 GymBottomSheet，让“我来磕线了”成为唯一主 CTA。
- 重做打卡 tab 和打卡流程，降低误触，先选体感再提交。
- 重做岩馆详情页的状态卡、资料区、反馈区和底部操作。
- 调整多足虫页为更完整的成长数据页。

## 不要做

- 不改 InstantDB schema、权限、写入规则。
- 不新增 npm 依赖。
- 不启动 Expo / Metro / 模拟器。
- 不做“换线情报”真实功能。

## 验收标准（Codex 自检）

- [ ] `npx tsc --noEmit` 无报错
- [ ] 首页首屏能看到“今日推荐”和明确状态判断
- [ ] BottomSheet 只有一个实心主按钮：`我来磕线了`
- [ ] 打卡流程必须先选体感再提交
- [ ] 详情页底部打卡比反馈更突出
- [ ] 多足虫页有统一视觉系统，不再是同质白卡堆叠

## 用户手动验证清单

- [ ] iOS 真机：首页 5 秒内能判断今天推荐去哪家
- [ ] 点击首页岩馆卡/地图 marker，BottomSheet 主按钮明显
- [ ] 打卡 tab 定位成功时能直接看到最近岩馆和“在这里打卡”
- [ ] 定位失败时仍能手动进入岩馆并打卡
- [ ] 打卡流程不会点体感立即提交，必须按“提交打卡”
- [ ] 详情页电话、官网、反馈、打卡入口都能使用
- [ ] 多足虫页空记录和有记录状态都可读

## 改动记录

- **日期**: 2026-05-10
- **改动文件**: `components/ui.tsx`(新), `app/(tabs)/index.tsx`(改), `components/GymBottomSheet.tsx`(改), `app/(tabs)/checkin.tsx`(改), `app/checkin/[gymId].tsx`(改), `app/gym/[id].tsx`(改), `app/(tabs)/profile.tsx`(改), `components/FeedbackModal.tsx`(改), `app/(tabs)/_layout.tsx`(改), `docs/tasks/10-ui-redesign.md`(新), `docs/changelogs/10-ui-redesign.md`(新)
- **新增依赖**: 无
- **注意事项**: 未改数据层；未实现“换线情报”真实功能；UI 真机表现需用户手动验证

> 详细验证方案见 `docs/changelogs/10-ui-redesign.md`
