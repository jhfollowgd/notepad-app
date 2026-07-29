# 云端记事本

基于 React + TypeScript + Vite + Tailwind CSS + shadcn/ui + Supabase 的记事本网站。

## 功能

- 新建 / 编辑 / 删除笔记
- 笔记置顶、6 种便签颜色
- 标题与内容全文搜索
- 邮箱注册 / 登录（Supabase Auth），每个用户只能看到自己的笔记（RLS 隔离）
- 数据保存在 Supabase（未配置时自动降级为浏览器本地存储，无需登录）
- 页面内置「Supabase 连接设置」：部署后直接在页面上填 URL 和 anon key 即可接入，无需重新构建

## 快速开始

### 1. 初始化 Supabase 数据库

1. 打开 [Supabase 控制台](https://supabase.com/dashboard)，创建（或选择）一个项目
2. 进入 **SQL Editor**，粘贴并执行 `supabase/schema.sql` 中的全部内容
3. （可选）若不想要求邮箱验证：Authentication → Providers → Email → 关闭 "Confirm email"

### 2. 连接 Supabase（两种方式，二选一）

**方式 A · 页面配置（推荐，静态部署也可用）**
打开网站 → 右上角设置图标（或登录页底部）→「Supabase 连接设置」→ 填入 Project URL 和 anon public key → 测试并保存。配置保存在浏览器 localStorage。

**方式 B · 构建时环境变量**

```bash
cp .env.example .env
```

```
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key
```

> 两种方式都不配置也可以运行，此时数据保存在浏览器 localStorage 中，无需登录，页面顶部显示「本地模式」。

### 3. 运行

```bash
npm install
npm run dev      # 开发模式
npm run build    # 生产构建，输出到 dist/
```

## 目录结构

```
supabase/schema.sql        数据库初始化脚本（建表 + 触发器 + 用户级 RLS 策略）
src/lib/supabase.ts        Supabase 客户端（运行时配置 + 环境变量双来源）
src/hooks/useAuth.ts       登录 / 注册 / 会话管理
src/hooks/useNotes.ts      笔记增删改查逻辑（云端 / 本地双模式）
src/types/note.ts          类型定义与颜色配置
src/sections/AuthPage.tsx      登录注册页
src/sections/ConnectDialog.tsx Supabase 连接设置弹窗
src/sections/NoteCard.tsx      笔记卡片
src/sections/NoteEditor.tsx    编辑弹窗
src/App.tsx                页面主入口（鉴权网关 + 笔记/相册导航）
src/hooks/useMedia.ts      相册/媒体增删逻辑（云端 / 本地双模式）
src/lib/idb.ts             本地模式下的 IndexedDB 媒体存储
src/types/media.ts         相册/媒体类型定义
src/sections/MediaLibrary.tsx 相册与媒体网格界面
```

## 相册 / 媒体库

顶部切换到「相册」标签即可使用：

- **相册管理**：新建相册、删除相册（连同其中媒体一并删除）
- **媒体上传**：支持照片与视频，可一次多选；未选具体相册时自动归入「未分类」
- **媒体管理**：网格展示，单条删除（图片用 `<img>`，视频用 `<video>` 直接播放）
- **双模式**：
  - 已配置 Supabase → 文件存到 Storage 桶 `media`，元数据存 `albums` / `media` 表，按 `user_id` 隔离（RLS）
  - 未配置 → 文件存浏览器 IndexedDB（二进制 Blob），刷新不丢失

## 安全说明

- RLS 策略为用户级隔离：`auth.uid() = user_id`，每个用户只能读写自己的笔记。
- 媒体桶 `media` 设为 public（读公开，便于 `<img>/<video>` 直接引用），写操作受 Storage 策略限制（只能操作自己 `user_id` 目录下的对象）。
- anon key 是公开密钥，配合 RLS 使用是安全的；切勿在前端使用 service_role key。
