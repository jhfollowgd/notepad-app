export type NoteColor = 'default' | 'yellow' | 'green' | 'blue' | 'pink' | 'purple'

export interface Note {
  id: string
  title: string
  content: string
  color: NoteColor
  pinned: boolean
  created_at: string
  updated_at: string
}

export const NOTE_COLORS: { value: NoteColor; label: string; bg: string; border: string }[] = [
  { value: 'default', label: '默认', bg: 'bg-white', border: 'border-gray-200' },
  { value: 'yellow', label: '柠檬黄', bg: 'bg-amber-50', border: 'border-amber-200' },
  { value: 'green', label: '薄荷绿', bg: 'bg-emerald-50', border: 'border-emerald-200' },
  { value: 'blue', label: '天空蓝', bg: 'bg-sky-50', border: 'border-sky-200' },
  { value: 'pink', label: '樱花粉', bg: 'bg-pink-50', border: 'border-pink-200' },
  { value: 'purple', label: '薰衣草', bg: 'bg-violet-50', border: 'border-violet-200' },
]

export function colorStyle(color: NoteColor) {
  return NOTE_COLORS.find((c) => c.value === color) ?? NOTE_COLORS[0]
}
