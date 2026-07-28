import { useEffect, useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { NOTE_COLORS, type Note, type NoteColor } from '@/types/note'
import type { NoteInput } from '@/hooks/useNotes'

interface NoteEditorProps {
  open: boolean
  note: Note | null // null = 新建
  onClose: () => void
  onSave: (input: NoteInput, id?: string) => Promise<void> | void
}

export function NoteEditor({ open, note, onClose, onSave }: NoteEditorProps) {
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [color, setColor] = useState<NoteColor>('default')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (open) {
      setTitle(note?.title ?? '')
      setContent(note?.content ?? '')
      setColor(note?.color ?? 'default')
    }
  }, [open, note])

  const handleSave = async () => {
    if (!title.trim() && !content.trim()) {
      onClose()
      return
    }
    setSaving(true)
    try {
      await onSave({ title: title.trim(), content, color }, note?.id)
      onClose()
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{note ? '编辑笔记' : '新建笔记'}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <Input
            placeholder="标题"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="text-base font-medium"
            maxLength={100}
          />
          <Textarea
            placeholder="写点什么吧……"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="min-h-[260px] resize-y text-sm leading-relaxed"
          />

          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-500">颜色：</span>
            {NOTE_COLORS.map((c) => (
              <button
                key={c.value}
                type="button"
                title={c.label}
                onClick={() => setColor(c.value)}
                className={`h-6 w-6 rounded-full border-2 ${c.bg} ${
                  color === c.value ? 'border-gray-700 ring-2 ring-gray-300' : c.border
                } transition-transform hover:scale-110`}
              />
            ))}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            取消
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? '保存中…' : '保存'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
