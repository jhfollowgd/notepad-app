import { useMemo, useRef, useState } from 'react'
import {
  Film,
  FolderPlus,
  Image as ImageIcon,
  Images,
  RefreshCw,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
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
import { useMedia } from '@/hooks/useMedia'
import type { Album, MediaItem } from '@/types/media'

export function MediaLibrary() {
  const {
    albums,
    media,
    loading,
    error,
    refresh,
    createAlbum,
    deleteAlbum,
    uploadMedia,
    deleteMedia,
    ensureDefaultAlbum,
  } = useMedia()

  const [selectedAlbum, setSelectedAlbum] = useState<string>('all')
  const [showNewAlbum, setShowNewAlbum] = useState(false)
  const [newAlbumName, setNewAlbumName] = useState('')
  const [uploading, setUploading] = useState(false)
  const [deletingMedia, setDeletingMedia] = useState<MediaItem | null>(null)
  const [deletingAlbum, setDeletingAlbum] = useState<Album | null>(null)

  const fileInputRef = useRef<HTMLInputElement>(null)

  const visible = useMemo(
    () => (selectedAlbum === 'all' ? media : media.filter((m) => m.album_id === selectedAlbum)),
    [media, selectedAlbum],
  )

  const countOf = (id: string) => media.filter((m) => m.album_id === id).length

  const handleCreateAlbum = async () => {
    const a = await createAlbum(newAlbumName)
    setNewAlbumName('')
    setShowNewAlbum(false)
    if (a) setSelectedAlbum(a.id)
  }

  const handleFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return
    setUploading(true)
    let target = selectedAlbum
    if (target === 'all') {
      const id = await ensureDefaultAlbum()
      if (!id) {
        setUploading(false)
        return
      }
      target = id
      setSelectedAlbum(id)
    }
    await uploadMedia(target, files)
    setUploading(false)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          出错了：{error}
        </div>
      )}

      {/* 相册选择栏 */}
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <button
          onClick={() => setSelectedAlbum('all')}
          className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
            selectedAlbum === 'all'
              ? 'bg-indigo-600 text-white'
              : 'bg-white text-gray-600 hover:bg-gray-100'
          }`}
        >
          全部（{media.length}）
        </button>

        {albums.map((a) => (
          <div
            key={a.id}
            className={`group flex items-center gap-1 rounded-full pl-4 pr-1.5 py-1 text-sm font-medium transition ${
              selectedAlbum === a.id
                ? 'bg-indigo-600 text-white'
                : 'bg-white text-gray-600 hover:bg-gray-100'
            }`}
          >
            <button onClick={() => setSelectedAlbum(a.id)}>
              {a.name}（{countOf(a.id)}）
            </button>
            <button
              onClick={() => setDeletingAlbum(a)}
              className="rounded-full p-1 hover:bg-black/10"
              title="删除相册"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}

        {showNewAlbum ? (
          <div className="flex items-center gap-2">
            <Input
              autoFocus
              placeholder="相册名称"
              value={newAlbumName}
              onChange={(e) => setNewAlbumName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && void handleCreateAlbum()}
              className="h-9 w-40"
            />
            <Button size="sm" onClick={() => void handleCreateAlbum()}>
              确定
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setShowNewAlbum(false)}>
              取消
            </Button>
          </div>
        ) : (
          <button
            onClick={() => setShowNewAlbum(true)}
            className="flex items-center gap-1 rounded-full border border-dashed border-gray-300 px-3 py-1.5 text-sm text-gray-500 hover:border-indigo-400 hover:text-indigo-600"
          >
            <FolderPlus className="h-4 w-4" /> 新建相册
          </button>
        )}

        <div className="ml-auto flex items-center gap-2">
          <Button variant="ghost" size="icon" title="刷新" onClick={() => void refresh()}>
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,video/*"
            multiple
            className="hidden"
            onChange={(e) => void handleFiles(e)}
          />
          <Button
            className="gap-1 bg-emerald-600 hover:bg-emerald-700"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
          >
            <Upload className="h-4 w-4" />
            {uploading ? '上传中…' : '上传照片/视频'}
          </Button>
        </div>
      </div>

      {/* 媒体网格 */}
      {loading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="aspect-square animate-pulse rounded-xl bg-gray-200/70" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-gray-400">
          <Images className="mb-4 h-14 w-14" />
          <p className="text-base">
            {albums.length === 0
              ? '还没有相册，点击「新建相册」开始整理你的照片和视频'
              : '这个相册还是空的，点击右上角「上传照片/视频」添加吧'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {visible.map((item) => (
            <div
              key={item.id}
              className="group relative overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm"
            >
              {item.type === 'image' ? (
                <img
                  src={item.url}
                  alt={item.name}
                  loading="lazy"
                  className="aspect-square w-full object-cover"
                />
              ) : (
                <video
                  src={item.url}
                  controls
                  preload="metadata"
                  className="aspect-square w-full bg-black object-contain"
                />
              )}

              <div className="flex items-center gap-1 px-2 py-1.5 text-xs text-gray-500">
                {item.type === 'image' ? (
                  <ImageIcon className="h-3.5 w-3.5 shrink-0" />
                ) : (
                  <Film className="h-3.5 w-3.5 shrink-0" />
                )}
                <span className="truncate">{item.name || (item.type === 'image' ? '图片' : '视频')}</span>
              </div>

              <button
                onClick={() => setDeletingMedia(item)}
                className="absolute right-2 top-2 hidden rounded-full bg-black/60 p-1.5 text-white hover:bg-red-600 group-hover:block"
                title="删除"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* 删除媒体确认 */}
      <AlertDialog open={!!deletingMedia} onOpenChange={(v) => !v && setDeletingMedia(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>删除这个媒体？</AlertDialogTitle>
            <AlertDialogDescription>
              「{deletingMedia?.name || (deletingMedia?.type === 'image' ? '图片' : '视频')}」将被永久删除，此操作无法撤销。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 hover:bg-red-700"
              onClick={() => {
                if (deletingMedia) void deleteMedia(deletingMedia)
                setDeletingMedia(null)
              }}
            >
              删除
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* 删除相册确认 */}
      <AlertDialog open={!!deletingAlbum} onOpenChange={(v) => !v && setDeletingAlbum(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>删除相册「{deletingAlbum?.name}」？</AlertDialogTitle>
            <AlertDialogDescription>
              相册内的 {deletingAlbum ? countOf(deletingAlbum.id) : 0} 个媒体也会一并删除，此操作无法撤销。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 hover:bg-red-700"
              onClick={() => {
                if (deletingAlbum) void deleteAlbum(deletingAlbum.id)
                setDeletingAlbum(null)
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
