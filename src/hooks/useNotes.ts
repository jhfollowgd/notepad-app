import { useCallback, useEffect, useState } from 'react'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'
import type { Note, NoteColor } from '@/types/note'

const LOCAL_KEY = 'cloud-notepad-notes'

/* ---------------- 本地存储降级实现 ---------------- */

function loadLocal(): Note[] {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_KEY) ?? '[]') as Note[]
  } catch {
    return []
  }
}

function saveLocal(notes: Note[]) {
  localStorage.setItem(LOCAL_KEY, JSON.stringify(notes))
}

/* ---------------- Hook ---------------- */

export interface NoteInput {
  title: string
  content: string
  color: NoteColor
}

export function useNotes() {
  const [notes, setNotes] = useState<Note[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const sortNotes = (list: Note[]) =>
    [...list].sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1
      return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
    })

  /** 拉取全部笔记 */
  const fetchNotes = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      if (supabase) {
        const { data, error } = await supabase
          .from('notes')
          .select('*')
          .order('pinned', { ascending: false })
          .order('updated_at', { ascending: false })
        if (error) throw error
        setNotes((data ?? []) as Note[])
      } else {
        setNotes(sortNotes(loadLocal()))
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : '加载笔记失败')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void fetchNotes()
  }, [fetchNotes])

  /** 新建笔记 */
  const createNote = useCallback(async (input: NoteInput): Promise<Note | null> => {
    setError(null)
    try {
      if (supabase) {
        const { data, error } = await supabase
          .from('notes')
          .insert({ title: input.title, content: input.content, color: input.color })
          .select()
          .single()
        if (error) throw error
        const note = data as Note
        setNotes((prev) => sortNotes([note, ...prev]))
        return note
      }
      const now = new Date().toISOString()
      const note: Note = {
        id: crypto.randomUUID(),
        title: input.title,
        content: input.content,
        color: input.color,
        pinned: false,
        created_at: now,
        updated_at: now,
      }
      setNotes((prev) => {
        const next = sortNotes([note, ...prev])
        saveLocal(next)
        return next
      })
      return note
    } catch (e) {
      setError(e instanceof Error ? e.message : '创建笔记失败')
      return null
    }
  }, [])

  /** 更新笔记 */
  const updateNote = useCallback(
    async (id: string, patch: Partial<Pick<Note, 'title' | 'content' | 'color' | 'pinned'>>) => {
      setError(null)
      try {
        if (supabase) {
          const { data, error } = await supabase
            .from('notes')
            .update(patch)
            .eq('id', id)
            .select()
            .single()
          if (error) throw error
          const updated = data as Note
          setNotes((prev) => sortNotes(prev.map((n) => (n.id === id ? updated : n))))
          return
        }
        setNotes((prev) => {
          const next = sortNotes(
            prev.map((n) =>
              n.id === id ? { ...n, ...patch, updated_at: new Date().toISOString() } : n,
            ),
          )
          saveLocal(next)
          return next
        })
      } catch (e) {
        setError(e instanceof Error ? e.message : '更新笔记失败')
      }
    },
    [],
  )

  /** 删除笔记 */
  const deleteNote = useCallback(async (id: string) => {
    setError(null)
    try {
      if (supabase) {
        const { error } = await supabase.from('notes').delete().eq('id', id)
        if (error) throw error
      }
      setNotes((prev) => {
        const next = prev.filter((n) => n.id !== id)
        if (!supabase) saveLocal(next)
        return next
      })
    } catch (e) {
      setError(e instanceof Error ? e.message : '删除笔记失败')
    }
  }, [])

  /** 切换置顶 */
  const togglePin = useCallback(
    async (note: Note) => updateNote(note.id, { pinned: !note.pinned }),
    [updateNote],
  )

  return {
    notes,
    loading,
    error,
    isCloud: isSupabaseConfigured,
    refresh: fetchNotes,
    createNote,
    updateNote,
    deleteNote,
    togglePin,
  }
}
