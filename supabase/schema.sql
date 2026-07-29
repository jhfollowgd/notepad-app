-- ============================================================
-- 云端记事本 - Supabase 数据库初始化脚本（多用户版）
-- 在 Supabase 控制台 → SQL Editor 中执行本脚本
-- 依赖 Supabase Auth（邮箱+密码登录，控制台默认已启用）
-- ============================================================

-- 1. 创建 notes 表（每条笔记归属一个用户）
create table if not exists public.notes (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title       text not null default '',
  content     text not null default '',
  color       text not null default 'default',   -- 便签颜色: default / yellow / green / blue / pink / purple
  pinned      boolean not null default false,     -- 是否置顶
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- 若你之前执行过旧版脚本（无 user_id），执行下面这行做迁移：
-- alter table public.notes add column if not exists user_id uuid not null default auth.uid() references auth.users (id) on delete cascade;

-- 2. 索引：按用户 + 置顶 + 更新时间查询
create index if not exists notes_user_idx on public.notes (user_id, pinned desc, updated_at desc);

-- 3. 自动维护 updated_at 字段
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists notes_set_updated_at on public.notes;
create trigger notes_set_updated_at
  before update on public.notes
  for each row
  execute function public.handle_updated_at();

-- 4. 启用行级安全 (RLS)
alter table public.notes enable row level security;

-- 5. RLS 策略：每个登录用户只能操作自己的笔记
-- 先清理旧版匿名策略（如果执行过旧脚本）
drop policy if exists "Allow anonymous select" on public.notes;
drop policy if exists "Allow anonymous insert" on public.notes;
drop policy if exists "Allow anonymous update" on public.notes;
drop policy if exists "Allow anonymous delete" on public.notes;
drop policy if exists "Users select own notes" on public.notes;
drop policy if exists "Users insert own notes" on public.notes;
drop policy if exists "Users update own notes" on public.notes;
drop policy if exists "Users delete own notes" on public.notes;

create policy "Users select own notes" on public.notes
  for select using (auth.uid() = user_id);

create policy "Users insert own notes" on public.notes
  for insert with check (auth.uid() = user_id);

create policy "Users update own notes" on public.notes
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users delete own notes" on public.notes
  for delete using (auth.uid() = user_id);

-- ============================================================
-- 相册 / 媒体库（照片、视频）
-- ============================================================

-- 6. albums 表：每个相册归属一个用户
create table if not exists public.albums (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name        text not null default '未命名相册',
  created_at  timestamptz not null default now()
);
create index if not exists albums_user_idx on public.albums (user_id, created_at desc);

-- 7. media 表：媒体文件元信息（文件本体存在 Storage 桶 media 中）
create table if not exists public.media (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  album_id     uuid not null references public.albums (id) on delete cascade,
  type         text not null check (type in ('image', 'video')),
  name         text not null default '',
  url          text not null default '',        -- 公开访问地址（Storage 桶为 public 时）
  storage_path text not null default '',        -- 在 Storage 桶中的路径 {user_id}/{album_id}/{uuid}-{name}
  created_at   timestamptz not null default now()
);
create index if not exists media_user_idx on public.media (user_id, created_at desc);
create index if not exists media_album_idx on public.media (album_id, created_at desc);

-- 8. 启用 RLS
alter table public.albums enable row level security;
alter table public.media  enable row level security;

drop policy if exists "Users select own albums" on public.albums;
drop policy if exists "Users insert own albums" on public.albums;
drop policy if exists "Users update own albums" on public.albums;
drop policy if exists "Users delete own albums" on public.albums;
drop policy if exists "Users select own media" on public.media;
drop policy if exists "Users insert own media" on public.media;
drop policy if exists "Users delete own media" on public.media;

create policy "Users select own albums" on public.albums for select using (auth.uid() = user_id);
create policy "Users insert own albums" on public.albums for insert with check (auth.uid() = user_id);
create policy "Users update own albums" on public.albums for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users delete own albums" on public.albums for delete using (auth.uid() = user_id);

create policy "Users select own media" on public.media for select using (auth.uid() = user_id);
create policy "Users insert own media" on public.media for insert with check (auth.uid() = user_id);
create policy "Users delete own media" on public.media for delete using (auth.uid() = user_id);

-- 9. Storage 媒体桶（public：读公开，写受策略限制）
insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do update set public = true;

-- Storage 对象策略：仅登录用户可对其 user_id 前缀下的对象做增删改
drop policy if exists "Media user upload" on storage.objects;
drop policy if exists "Media user read" on storage.objects;
drop policy if exists "Media user update" on storage.objects;
drop policy if exists "Media user delete" on storage.objects;

create policy "Media user upload" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Media user update" on storage.objects
  for update to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Media user delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);

-- ============================================================
-- 提示：
-- 1) 若不想要求邮箱验证，可在控制台 Authentication → Providers →
--    Email 中关闭 "Confirm email"，注册后即可直接登录。
-- 2) anon key 是公开密钥，配合 RLS 使用是安全的；
--    切勿在前端使用 service_role key。
-- 3) media 桶设为 public，文件地址可直接在 <img>/<video> 中引用；
--    写操作仍受上述 Storage 策略限制（只能操作自己 user_id 目录）。
-- ============================================================
