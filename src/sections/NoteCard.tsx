import { Pin, PinOff, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { colorStyle, type Note } from '@/types/note'

interface NoteCardProps {
  note: Note
  onEdit: (note: Note) => void
  onDelete: (note: Note) => void
  onTogglePin: (note: Note) => void
}

function formatTime(iso: string) {
  const d = new Date(iso)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate(),
  ).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(
    2,
    '0',
  )}`
}

export function NoteCard({ note, onEdit, onDelete, onTogglePin }: NoteCardProps) {
  const style = colorStyle(note.color)

  return (
    <div
      className={`group relative flex h-48 cursor-pointer flex-col rounded-xl border ${style.bg} ${style.border} p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md`}
      onClick={() => onEdit(note)}
    >
      {note.pinned && (
        <Pin className="absolute right-3 top-3 h-4 w-4 rotate-45 text-amber-500" fill="currentColor" />
      )}

      <h3 className="mb-1 line-clamp-1 pr-6 text-base font-semibold text-gray-800">
        {note.title || '无标题'}
      </h3>
      <p className="flex-1 overflow-hidden whitespace-pre-wrap text-sm leading-relaxed text-gray-600 [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:4]">
        {note.content || '（空白笔记）'}
      </p>

      <div className="mt-2 flex items-center justify-between">
        <span className="text-xs text-gray-400">{formatTime(note.updated_at)}</span>
        <div
          className="flex gap-1 opacity-0 transition-opacity group-hover:opacity-100"
          onClick={(e) => e.stopPropagation()}
        >
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-gray-500 hover:text-amber-600"
            title={note.pinned ? '取消置顶' : '置顶'}
            onClick={() => onTogglePin(note)}
          >
            {note.pinned ? <PinOff className="h-4 w-4" /> : <Pin className="h-4 w-4" />}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-gray-500 hover:text-red-600"
            title="删除"
            onClick={() => onDelete(note)}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  )
}
