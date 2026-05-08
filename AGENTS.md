# 多足虫 / Duo Zu Chong — 项目上下文

> 本文件最顶部是项目专属上下文。下方"About InstantDB"部分是 InstantDB 通用规范，写数据相关代码时遵守。

## 项目简介

多足虫是一个上海攀岩馆换线状态追踪 App。用户打开后能快速判断今天去哪家岩馆最值得去（哪家可能刚换线、哪家可能快换线）。

## 技术栈

- Expo ~54 + React Native 0.81（新架构已启用）
- Expo Router 6（文件路由，pages 放 `app/` 目录）
- InstantDB（实时数据库，无需自建后端）
- NativeWind 4（样式系统，用 `className` 写 Tailwind 类名）
- TypeScript（strict mode 开启）
- 包管理器：**npm**

## 文件结构

| 路径 | 用途 |
|------|------|
| `instant.schema.ts` | InstantDB 数据模型，改完必须运行 `npx instant-cli push` |
| `instant.perms.ts` | InstantDB 权限规则 |
| `lib/db.ts` | InstantDB 客户端初始化 |
| `app/` | 所有页面（Expo Router 文件路由） |
| `components/` | 可复用组件 |
| `docs/prd.md` | 产品需求文档（必读） |
| `docs/schema.md` | InstantDB schema 设计说明 |
| `docs/tasks/0X-*.md` | 各功能任务文件（按编号顺序执行） |

## 代码规范

- **样式**：只用 NativeWind `className`，不用 `StyleSheet.create`
- **数据**：只用 InstantDB，不引入 Supabase / Firebase / REST API / axios / fetch
- **路由**：只用 Expo Router 文件路由，不直接调用 react-navigation API
- **组件**：放 `components/` 目录
- **依赖**：不安装新 npm 包，除非任务文件明确要求；安装时用 `npx expo install <pkg>`（保证版本兼容）

## App 结构

3 个底部 tab：**首页（列表+地图）**、**打卡**、**多足虫**。
隐藏路由：`/admin`（不在 tab 里）。

## 状态术语

| 颜色 | 术语 | 触发条件 |
|------|------|----------|
| 🟢 绿 | 新鲜期 | 距上次换线 0–13 天 |
| 🟡 黄 | 半衰期 | 距上次换线 14–24 天 |
| 🔴 红 | 高危期 | 距上次换线 25+ 天，或社区确认正在换线 |

## 执行任务的工作方式

1. 接到任务时，先读 `docs/tasks/0X-*.md` 任务文件本身
2. **只在任务文件明确引用时才读** `docs/prd.md`、`docs/schema.md`（不要每次都通读，浪费 token）
3. 严格遵守任务文件里的"要修改的文件"和"不要做"列表
4. 完成后按"验收标准"自检
5. 不确定的地方在终端里向用户提问，不要瞎猜

## 验证规则（重要，省 token）

**Codex 只做静态/CI 类验证，不做交互验证：**

✅ 允许：
- `npx tsc --noEmit` 类型检查
- `npx instant-cli push --yes`（schema 推送）
- 读自己刚写的代码确认逻辑

❌ 禁止：
- `npx expo start`（交互式长进程，会卡住，不会自己退出）
- 启动 Metro bundler / 模拟器 / 任何 dev server
- 尝试模拟用户点击、截屏、scan QR
- 往真实数据库塞 fake 数据来"验证"

UI 行为、真机表现、GPS、地图加载等，**全部由用户在手机上手动验证**。Codex 完成代码 + 静态检查后立即停止汇报，不要试图证明 UI 工作正常。

## 任务完成后的改动记录

每个任务完成后，必须生成改动记录，包含代码变更摘要 + 用户验证方案。分两步：

### 1. 创建 `docs/changelogs/0X-xxx.md`

参照 `docs/changelogs/_TEMPLATE.md` 格式，包含：

- **改动文件**：表格，标注 新/改/删（含 `package.json` 等配置文件）
- **新增依赖**：具体包名和版本，无则写"无"
- **注意事项**：真正重要的，不超过 3 条
- **用户验证方案**：逐步操作说明，编号分步骤，手机可直接照着做。覆盖正常流程、边界情况、多设备场景

### 2. 在任务文件末尾追加 `## 改动记录`

摘要版，格式：

```md
## 改动记录

- **日期**: YYYY-MM-DD
- **改动文件**: `lib/foo.ts`(新), `components/Bar.tsx`(改)
- **新增依赖**: `expo-xxx`（无则写"无"）
- **注意事项**: 关键点，不超过 3 条

> 详细验证方案见 `docs/changelogs/0X-xxx.md`
```

## MVP 明确不做的功能

正式登录、头像昵称、好友系统、推送通知、多城市、支付、复杂权限系统

---

# About InstantDB aka Instant

Instant is a client-side database (Modern Firebase) with built-in queries, transactions, auth, permissions, storage, real-time, and offline support.

# Instant SDKs

Instant provides client-side JS SDKs and an admin SDK:

- `@instantdb/core` --- vanilla JS
- `@instantdb/react` --- React
- `@instantdb/react-native` --- React Native / Expo
- `@instantdb/solidjs` --- SolidJS
- `@instantdb/svelte` --- Svelte
- `@instantdb/admin` --- backend scripts / servers

When installing, always check what package manager the project uses (npm, pnpm,
bun) first and then install the latest version of the Instant SDK. If working in
React use Next and Tailwind unless specified otherwise.

# Managing Instant Apps

## Prerequisites

Look for `instant.schema.ts` and `instant.perms.ts`. These define the schema and permissions.
Look for an app id and admin token in `.env` or another env file.

If schema/perm files exist but the app id/admin token are missing, ask the user where to find them or whether to create a new app.

To create a new app:

```bash
npx instant-cli init-without-files --title <APP_NAME>
```

This outputs an app id and admin token. Store them in an env file.

If you get an error related to not being logged in tell the user to:

- Sign up for free or log in at https://instantdb.com
- Then run `npx instant-cli login` to authenticate the CLI
- Then re-run the init command

If you have an app id/admin token but no schema/perm files, pull them:

```bash
npx instant-cli pull --yes
```

## Schema changes

Edit `instant.schema.ts`, then push:

```bash
npx instant-cli push schema --yes
```

New fields = additions; missing fields = deletions.

To rename fields:

```bash
npx instant-cli push schema --rename 'posts.author:posts.creator stores.owner:stores.manager' --yes
```

## Permission changes

Edit `instant.perms.ts`, then push:

```bash
npx instant-cli push perms --yes
```

# CRITICAL Query Guidelines

CRITICAL: When using React make sure to follow the rules of hooks. Remember, you can't have hooks show up conditionally.

CRITICAL: You MUST index any field you want to filter or order by in the schema. If you do not, you will get an error when you try to filter or order by it.

Here is how ordering works:

```
Ordering:        order: { field: 'asc' | 'desc' }

Example:         $: { order: { dueDate: 'asc' } }

Notes:           - Field must be indexed + typed in schema
                 - Cannot order by nested attributes (e.g. 'owner.name')
```

CRITICAL: Here is a concise summary of the `where` operator map which defines all the filtering options you can use with InstantDB queries to narrow results based on field values, comparisons, arrays, text patterns, and logical conditions.

```
Equality:        { field: value }

Inequality:      { field: { $ne: value } }

Null checks:     { field: { $isNull: true | false } }

Comparison:      $gt, $lt, $gte, $lte   (indexed + typed fields only)

Sets:            { field: { $in: [v1, v2] } }

Substring:       { field: { $like: 'Get%' } }      // case-sensitive
                  { field: { $ilike: '%get%' } }   // case-insensitive

Logic:           and: [ {...}, {...} ]
                  or:  [ {...}, {...} ]

Nested fields:   'relation.field': value
```

CRITICAL: The operator map above is the full set of `where` filters Instant
supports right now. There is no `$exists`, `$nin`, or `$regex`. And `$like` and
`$ilike` are what you use for `startsWith` / `endsWith` / `includes`.

CRITICAL: Pagination keys (`limit`, `offset`, `first`, `after`, `last`, `before`) only work on top-level namespaces. DO NOT use them on nested relations or else you will get an error.

CRITICAL: If you are unsure how something works in InstantDB you fetch the relevant urls in the documentation to learn more.

# CRITICAL Permission Guidelines

Below are some CRITICAL guidelines for writing permissions in InstantDB.

## `data.ref`

- Use `data.ref("<path.to.attr>")` for linked attributes.
- Always returns a **list**.
- Must end with an **attribute**.

**Correct**

```cel
auth.id in data.ref('post.author.id') // auth.id in list of author ids
data.ref('owner.id') == [] // there is no owner
```

**Errors**

```cel
auth.id in data.post.author.id
auth.id in data.ref('author')
data.ref('admins.id') == auth.id
auth.id == data.ref('owner.id')
data.ref('owner.id') == null
data.ref('owner.id').length > 0
```

## `auth.ref`

- Same as `data.ref` but path must start with `$user`.
- Returns a list.

**Correct**

```cel
'admin' in auth.ref('$user.role.type')
auth.ref('$user.role.type')[0] == 'admin'
```

**Errors**

```cel
auth.ref('role.type')
auth.ref('$user.role.type') == 'admin'
```

## Unsupported

```cel
newData.ref('x')
data.ref(someVar + '.members.id')
```

## $users Permissions

- Default `view` permission is `auth.id == data.id`
- Default `update` and `delete` permissions is false
- Default `create` permission is true (anyone can sign up)
- Can override `view`, `update`, and `create`
- Cannot override `delete`
- The `create` rule runs during auth signup flows (not via `transact`). Use it to restrict signups or validate `extraFields`.
- `extraFields` require an explicit `create` rule. Without one, signup is blocked to prevent unvalidated writes.

## $files Permissions

- Default permissions are all false. Override as needed to allow access.
- `data.ref` does not work for `$files` permissions.
- Use `data.path.startsWith(...)` or `data.path.endsWith(...)` to write
  path-based rules.

## Field-level Permissions

Restrict access to specific fields while keeping the entity public:

```json
{
  "$users": {
    "allow": {
      "view": "true"
    },
    "fields": {
      "email": "auth.id == data.id"
    }
  }
}
```

Notes:

- Field rules override entity-level `view` for that field
- Useful for hiding sensitive data (emails, phone numbers) on public entities

# CRITICAL Storage Guidelines

CRITICAL: If an app displays images or files, use Instant Storage. Do not store
URLs as string attributes on your entities. This includes seed scripts: do not
use placeholder image URLs (e.g. picsum.photos) as string attributes to fake
file support.

Uploads auto-create `$files` entities. Link them to your data via the schema,
then query through the relationship to get URLs.

CRITICAL: You MUST include `$files` in your schema entities if you use Storage.

CRITICAL: `$files` entities can only be created via `db.storage.uploadFile`. You
cannot create `$files` via `db.transact`, and you cannot set `url` via transactions.

```tsx
entities: {
  $files: i.entity({
    path: i.string().unique().indexed(),
    url: i.string(),
  }),
  posts: i.entity({
    caption: i.string(),
  }),
},
links: {
  postImage: {
    forward: { on: "posts", has: "one", label: "image" },
    reverse: { on: "$files", has: "many", label: "posts" },
  },
}

// Upload and link the returned file ID to your entity
const postId = id();
const { data } = await db.storage.uploadFile(`posts/${postId}/${file.name}`, file);
db.transact(
  db.tx.posts[postId].update({ caption }).link({ image: data.id })
);

// Query through the relationship to get the URL
const { data } = db.useQuery({ posts: { image: {} } });
<img src={post.image.url} />
```

# CRITICAL Rooms Guidelines

CRITICAL: Hooks for presence and topics live on `db.rooms` and take the room as the first arg. The room object itself has no `usePresence` or `publishPresence` methods.

Rooms host two ephemeral primitives: presence (cursor positions, who's online) and topics (live reactions). Use them only for data that should NOT persist. Persisted data via `transact` already syncs in real-time to all subscribed clients, so reach for rooms only when the data is intentionally ephemeral.

## Presence

Each peer publishes a presence object readable by all other peers in the room. Retained for the connection and cleaned up automatically on disconnect.

```tsx
const room = db.room('chat', 'main');
const { user, peers, publishPresence } = db.rooms.usePresence(room, {
  initialPresence: { x: 0, y: 0 },
});
// peers is keyed by peerId, not an array. Use Object.values(peers) to iterate
publishPresence({ x: 50, y: 50 });
```

## Topics

Topic payloads aren't retained. Peers only see events fired while they're listening.

```tsx
const room = db.room('chat', 'main');

const publishEmoji = db.rooms.usePublishTopic(room, 'emoji');
publishEmoji({ name: 'fire' });

db.rooms.useTopicEffect(room, 'emoji', (payload) => {
  animateEmoji(payload.name);
});
```

# Best Practices

## Pass `schema` when initializing Instant

Always pass `schema` when initializing Instant to get type safety for queries and transactions

```tsx
import schema from '@/instant.schema`

// On client
import { init } from '@instantdb/react'; // or your relevant Instant SDK
const clientDb = init({ appId, schema });

// On backend
import { init } from '@instantdb/admin';
const adminDb = init({ appId, adminToken, schema });
```

## Use `id()` to generate ids

Always use `id()` to generate ids for new entities

```tsx
import { id } from '@instantdb/react'; // or your relevant Instant SDK
import { clientDb } from '@/lib/clientDb
clientDb.transact(clientDb.tx.todos[id()].create({ title: 'New Todo' }));
```

## Use Instant utility types for data models

Always use Instant utility types to type data models

```tsx
import { AppSchema } from '@/instant.schema';

type Todo = InstaQLEntity<AppSchema, 'todos'>; // todo from clientDb.useQuery({ todos: {} })
type PostsWithProfile = InstaQLEntity<
  AppSchema,
  'posts',
  { author: { avatar: {} } }
>; // post from clientDb.useQuery({ posts: { author: { avatar: {} } } })
```

## Use `db.useAuth` or `db.subscribeAuth` for auth state

```tsx
import { clientDb } from '@/lib/clientDb';

// For react/react-native apps use db.useAuth
function App() {
  const { isLoading, user, error } = clientDb.useAuth();
  if (isLoading) { return null; }
  if (error) { return <Error message={error.message /}></div>; }
  if (user) { return <Main />; }
  return <Login />;
}

// For vanilla JS apps use db.subscribeAuth
function App() {
  renderLoading();
  db.subscribeAuth((auth) => {
    if (auth.error) { renderAuthError(auth.error.message); }
    else if (auth.user) { renderLoggedInPage(auth.user); }
    else { renderSignInPage(); }
  });
}
```

## Set custom properties at signup with `extraFields`

Pass `extraFields` to any sign-in method to write custom `$users` properties atomically on user creation.
Fields must be defined as optional attrs on `$users` in your schema.
Use the `created` boolean to scaffold data for new users.

```tsx
// Set properties at signup
const { user, created } = await db.auth.signInWithMagicCode({
  email,
  code,
  extraFields: { nickname, createdAt: Date.now() },
});

// Scaffold data for new users
if (created) {
  db.transact([
    db.tx.settings[id()]
      .update({ theme: 'light', notifications: true })
      .link({ user: user.id }),
  ]);
}
```

# Ad-hoc queries from the CLI

Run `npx instant-cli query '{ posts: {} }' --admin` to query your app. A context flag is required: `--admin`, `--as-email <email>`, or `--as-guest`. Also supports `--app <id>`.

# Instant Documentation

The bullets below are links to the Instant documentation. They provide detailed information on how to use different features of InstantDB. Each line follows the pattern of

- [TOPIC](URL): Description of the topic.

Fetch the URL for a topic to learn more about it.

- [Common mistakes](https://instantdb.com/docs/common-mistakes.md): Common mistakes when working with Instant
- [Initializing Instant](https://instantdb.com/docs/init.md): How to integrate Instant with your app.
- [Modeling data](https://instantdb.com/docs/modeling-data.md): How to model data with Instant's schema.
- [Writing data](https://instantdb.com/docs/instaml.md): How to write data with Instant using InstaML.
- [Reading data](https://instantdb.com/docs/instaql.md): How to read data with Instant using InstaQL.
- [Instant on the Backend](https://instantdb.com/docs/backend.md): How to use Instant on the server with the Admin SDK.
- [Patterns](https://instantdb.com/docs/patterns.md): Common patterns for working with InstantDB.
- [Auth](https://instantdb.com/docs/auth/magic-codes.md): How to add magic code auth to your Instant app.
- [Guest Auth](https://www.instantdb.com/docs/auth/guest-auth.md): How to add guest auth to your Instant app.
- [Other Auth](https://instantdb.com/docs/auth.md): Additional auth methods supported by Instant.
- [Managing users](https://instantdb.com/docs/users.md): How to manage users in your Instant app.
- [Presence, Cursors, and Activity](https://instantdb.com/docs/presence-and-topics.md): How to add ephemeral features like presence and cursors to your Instant app.
- [Instant CLI](https://instantdb.com/docs/cli.md): How to use the Instant CLI to manage schema.
- [Storage](https://instantdb.com/docs/storage.md): How to upload and serve files with Instant.
- [Streams](https://instantdb.com/docs/streams.md): How to use streams with Instant.
- [Stripe Payments](https://instantdb.com/docs/stripe-payments.md): How to integrate Stripe payments with Instant.
- [React Native](https://instantdb.com/docs/start-rn.md): How to use Instant in React Native apps.
- [Vanilla JS](https://instantdb.com/docs/start-vanilla.md): How to use Instant in vanilla JS apps.
- [SolidJS](https://instantdb.com/docs/start-solidjs.md): How to use Instant in SolidJS apps.
- [Svelte](https://instantdb.com/docs/start-svelte.md): How to use Instant in Svelte apps.
- [TanStack](https://instantdb.com/docs/start-tanstack.md): How to use Instant in TanStack apps.

# Final Note

Think before you answer. Make sure your code passes typechecks `tsc --noEmit` and works as expected.
Remember! AESTHETICS ARE VERY IMPORTANT. All apps should LOOK AMAZING and have GREAT FUNCTIONALITY!
