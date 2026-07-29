import { useMemo, useState } from 'react'
import {
  Cloud,
  HardDrive,
  Images,
  LogOut,
  NotebookPen,
  Plus,
  RefreshCw,
  Search,
  Settings,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useAuth } from '@/hooks/useAuth'
import { useNotes, type NoteInput } from '@/hooks/useNotes'
import { AuthPage } from '@/sections/AuthPage'
import { ConnectDialog } from '@/sections/ConnectDialog'
import { NoteCard } from '@/sections/NoteCard'
import { NoteEditor } from '@/sections/NoteEditor'
import { MediaLibrary } from '@/sections/MediaLibrary'
import type { Note } from '@/types/note'

function App() {
  const { user, loading: authLoading, signIn, signUp, signOut, isCloud } = useAuth()
  const [connectOpen, setConnectOpen] = useState(false)

  const needAuth = isCloud && !user

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <RefreshCw className="h-6 w-6 animate-spin text-indigo-400" />
      </div>
    )
  }

  if (needAuth) {
    return (
      <>
        <AuthPage onSignIn={signIn} onSignUp={signUp} onOpenSettings={() => setConnectOpen(true)} />
        <ConnectDialog open={connectOpen} onClose={() => setConnectOpen(false)} />
      </>
    )
  }

  return (
    <MainApp
      isCloud={isCloud}
      userEmail={user?.email ?? null}
      onSignOut={() => void signOut()}
      connectOpen={connectOpen}
      setConnectOpen={setConnectOpen}
    />
  )
}

interface MainAppProps {
  isCloud: boolean
  userEmail: string | null
  onSignOut: () => void
  connectOpen: boolean
  setConnectOpen: (v: boolean) => void
}

function MainApp({ isCloud, userEmail, onSignOut, connectOpen, setConnectOpen }: MainAppProps) {
  const [tab, setTab] = useState<'notes' | 'media'>('notes')

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100">
      {/* 顶部栏 */}
      <header className="sticky top-0 z-10 border-b bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
          <div className="flex items-center gap-2">
            <NotebookPen className="h-6 w-6 text-indigo-600" />
            <h1 className="text-lg font-bold text-gray-800">云端记事本</h1>
            <Badge
              variant="outline"
              className={
                isCloud
                  ? 'gap-1 border-emerald-300 bg-emerald-50 text-emerald-700'
                  : 'gap-1 border-amber-300 bg-amber-50 text-amber-700'
              }
            >
              {isCloud ? <Cloud className="h-3 w-3" /> : <HardDrive className="h-3 w-3" />}
              {isCloud ? '云端同步' : '本地模式'}
            </Badge>
          </div>

          {/* 切换：笔记 / 相册 */}
          <nav className="ml-4 flex items-center gap-1 rounded-lg bg-gray-100 p-1">
            <button
              onClick={() => setTab('notes')}
              className={`flex items-center gap-1 rounded-md px-3 py-1.5 text-sm font-medium transition ${
                tab === 'notes' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <NotebookPen className="h-4 w-4" /> 笔记
            </button>
            <button
              onClick={() => setTab('media')}
              className={`flex items-center gap-1 rounded-md px-3 py-1.5 text-sm font-medium transition ${
                tab === 'media' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <Images className="h-4 w-4" /> 相册
            </button>
          </nav>

          <div className="ml-auto">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="icon" title="账号与设置">
                  <Settings className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64">
                <DropdownMenuLabel className="truncate">
                  {isCloud ? (userEmail ?? '已登录') : '本地模式（数据保存在本浏览器）'}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => setConnectOpen(true)}>
                  <Settings className="mr-2 h-4 w-4" /> Supabase 连接设置
                </DropdownMenuItem>
                {isCloud && (
                  <DropdownMenuItem onClick={onSignOut} className="text-red-600">
                    <LogOut className="mr-2 h-4 w-4" /> 退出登录
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      {/* 主体 */}
      <main>
        {tab === 'notes' ? <NotesView /> : <MediaLibrary />}
      </main>

      {/* Supabase 连接设置（全局） */}
      <ConnectDialog open={connectOpen} onClose={() => setConnectOpen(false)} />
    </div>
  )
}

function NotesView() {
  const { notes, loading, error, refresh, createNote, updateNote, deleteNote, togglePin } = useNotes()

  const [keyword, setKeyword] = useState('')
  const [editorOpen, setEditorOpen] = useState(false)
  const [editingNote, setEditingNote] = useState<Note | null>(null)
  const [deleting, setDeleting] = useState<Note | null>(null)

  const filtered = useMemo(() => {
    const kw = keyword.trim().toLowerCase()
    if (!kw) return notes
    return notes.filter(
      (n) => n.title.toLowerCase().includes(kw) || n.content.toLowerCase().includes(kw),
    )
  }, [notes, keyword])

  const handleSave = async (input: NoteInput, id?: string) => {
    if (id) await updateNote(id, input)
    else await createNote(input)
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      {/* 笔记工具条 */}
      <div className="mb-5 flex items-center gap-3">
        <div className="relative w-full max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <Input
            placeholder="搜索标题或内容…"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            className="bg-white pl-9"
          />
        </div>
        <Button variant="ghost" size="icon" title="刷新" onClick={() => void refresh()}>
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
        </Button>
        <Button
          className="ml-auto gap-1 bg-indigo-600 hover:bg-indigo-700"
          onClick={() => {
            setEditingNote(null)
            setEditorOpen(true)
          }}
        >
          <Plus className="h-4 w-4" /> 新建笔记
        </Button>
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          出错了：{error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-48 animate-pulse rounded-xl bg-gray-200/70" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-gray-400">
          <NotebookPen className="mb-4 h-14 w-14" />
          <p className="text-base">
            {keyword ? '没有找到匹配的笔记' : '还没有笔记，点击右上角「新建笔记」开始记录吧'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((note) => (
            <NoteCard
              key={note.id}
              note={note}
              onEdit={(n) => {
                setEditingNote(n)
                setEditorOpen(true)
              }}
              onDelete={setDeleting}
              onTogglePin={(n) => void togglePin(n)}
            />
          ))}
        </div>
      )}

      {/* 编辑弹窗 */}
      <NoteEditor
        open={editorOpen}
        note={editingNote}
        onClose={() => setEditorOpen(false)}
        onSave={handleSave}
      />

      {/* 删除确认 */}
      <AlertDialog open={!!deleting} onOpenChange={(v) => !v && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>删除这条笔记？</AlertDialogTitle>
            <AlertDialogDescription>
              「{deleting?.title || '无标题'}」将被永久删除，此操作无法撤销。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 hover:bg-red-700"
              onClick={() => {
                if (deleting) void deleteNote(deleting.id)
                setDeleting(null)
              }}
            >
              删除
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

export default App
