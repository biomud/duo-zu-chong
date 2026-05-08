# Task 08: 地图视图（首页 List/Map 切换）

> 依赖：Task 03（首页已有"列表↔地图"切换按钮，地图视图为空白占位）、Task 04（GymBottomSheet 组件已实现）

## 目标

用 `react-native-maps` 实现首页地图视图，岩馆作为 marker 显示，颜色对应状态，点击 marker 弹出统一的 GymBottomSheet。

## 要做的

### 1. 安装 react-native-maps

```bash
npx expo install react-native-maps
```

> 注意：iOS 上 Expo Go 默认能用 Apple Maps，无需额外配置。Android 上 Expo Go 用 Google Maps，需要配置 API key 才能完整支持。**MVP 阶段只在 iOS 测试**，Android 跑不出地图也接受。

### 2. 地图视图组件

新建 `components/GymMap.tsx`：

```tsx
interface Props {
  gyms: Gym[];
  filter: GymStatus[]; // 当前激活的状态筛选
  searchQuery: string;
  onSelectGym: (gym: Gym) => void;
}
```

实现：
- 用 `<MapView>` 占满父容器
- 初始 `region` 设为上海市中心：`{ latitude: 31.2304, longitude: 121.4737, latitudeDelta: 0.3, longitudeDelta: 0.3 }`
- 对每家岩馆渲染 `<Marker>`：
  - `coordinate` 来自 gym.latitude / gym.longitude
  - `pinColor` 用状态色（绿/黄/红的 hex）
  - 点击 marker 调用 `onSelectGym(gym)`
- 应用同样的 search + filter 过滤逻辑（与列表视图共享，最好抽出 `useFilteredGyms` hook）

### 3. 抽出共享 hook

新建 `hooks/useFilteredGyms.ts`：

```ts
export function useFilteredGyms(
  gyms: Gym[],
  searchQuery: string,
  activeFilters: GymStatus[]
): Gym[]
```

把 Task 03 首页里的过滤逻辑迁移到这里，列表视图和地图视图都用它。

### 4. 修改首页

`app/(tabs)/index.tsx`：
- 删除"地图占位"内容
- 根据 `viewMode` state（'list' | 'map'）切换渲染：
  - `'list'`：现有 FlatList
  - `'map'`：`<GymMap gyms={...} filter={...} searchQuery={...} onSelectGym={...} />`
- Map 视图选择岩馆 → 复用现有 GymBottomSheet 状态触发

### 5. 当前位置点

如果用户已授权定位（在 Task 06 装了 expo-location），地图上显示蓝点表示当前位置：
- 用 `<MapView showsUserLocation={true} />`（iOS 自带，无需额外代码）
- 没授权时不显示，不主动请求权限（首次打卡时会请求）

## 不要做

- 不要做 marker 聚合（MVP 岩馆数量少，不需要）
- 不要做路线规划
- 不要做"导航到这里"
- 不要为 Android 配置 Google Maps API key（MVP 仅 iOS 测试）
- 不要换地图库（react-native-maps 是 Expo 官方推荐）

## 验收标准（Codex 自检）

- [ ] 文件存在：`components/GymMap.tsx`、`hooks/useFilteredGyms.ts`
- [ ] `react-native-maps` 已通过 `npx expo install` 安装
- [ ] `npx tsc --noEmit` 无报错
- [ ] 首页根据 viewMode state 切换 list/map（旧"地图占位"已删）
- [ ] Marker 颜色用状态色映射，不是默认红色

## 不要做的验证

- ❌ 不要运行 `npx expo start`
- ❌ 不要尝试在模拟器跑

## 用户手动验证清单

- [ ] iOS 真机：切到地图能看到上海地图
- [ ] Marker 颜色正确，点击弹 bottom sheet
- [ ] 搜索/筛选实时影响 marker
- [ ] 切回列表，状态保持

## 完成后给用户的话

报告改了哪些文件、装了哪些包、tsc 通过。停止。
