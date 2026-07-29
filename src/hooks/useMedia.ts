import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'
import { idbGetAll, idbPut, idbDelete, idbGetByIndex } from '@/lib/idb'
import type { Album, MediaItem, MediaRecord, MediaType } from '@/types/media'

const STORE_ALBUMS = 'albums'
const STORE_MEDIA = 'media'

export function useMedia() {
  const [albums, setAlbums] = useState<Album[]>([])
  const [media, setMedia] = useState<MediaItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // 本地模式下为 Blob 生成的 object URL，需要在刷新/卸载时回收
  const objectUrls = useRef<string[]>([])
  const revokeUrls = useCallback(() => {
    objectUrls.current.forEach((u) => URL.revokeObjectURL(u))
    objectUrls.current = []
  }, [])

  useEffect(() => () => revokeUrls(), [revokeUrls])

  /** 拉取相册与媒体 */
  const refresh = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      if (supabase) {
        const [a, m] = await Promise.all([
          supabase.from('albums').select('*').order('created_at', { ascending: false }),
          supabase.from('media').select('*').order('created_at', { ascending: false }),
        ])
        if (a.error) throw a.error
        if (m.error) throw m.error
        setAlbums((a.data ?? []) as Album[])
        setMedia((m.data ?? []) as MediaItem[])
      } else {
        const [albumRows, records] = await Promise.all([
          idbGetAll<Album>(STORE_ALBUMS),
          idbGetAll<MediaRecord>(STORE_MEDIA),
        ])
        revokeUrls()
        const items: MediaItem[] = records.map((r) => {
          const url = URL.createObjectURL(r.blob)
          objectUrls.current.push(url)
          return {
            id: r.id,
            album_id: r.album_id,
            type: r.type,
            name: r.name,
            url,
            created_at: r.created_at,
          }
        })
        setAlbums(
          albumRows.sort(
            (x, y) => new Date(y.created_at).getTime() - new Date(x.created_at).getTime(),
          ),
        )
        setMedia(
          items.sort(
            (x, y) => new Date(y.created_at).getTime() - new Date(x.created_at).getTime(),
          ),
        )
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : '加载媒体失败')
    } finally {
      setLoading(false)
    }
  }, [revokeUrls])

  useEffect(() => {
    void refresh()
  }, [refresh])

  /** 新建相册 */
  const createAlbum = useCallback(
    async (name: string): Promise<Album | null> => {
      const trimmed = name.trim() || '未命名相册'
      setError(null)
      try {
        if (supabase) {
          const { data, error } = await supabase
            .from('albums')
            .insert({ name: trimmed })
            .select()
            .single()
          if (error) throw error
          const album = data as Album
          setAlbums((prev) => [album, ...prev])
          return album
        }
        const album: Album = {
          id: crypto.randomUUID(),
          name: trimmed,
          created_at: new Date().toISOString(),
        }
        await idbPut(STORE_ALBUMS, album)
        setAlbums((prev) => [album, ...prev])
        return album
      } catch (e) {
        setError(e instanceof Error ? e.message : '创建相册失败')
        return null
      }
    },
    [],
  )

  /** 删除相册（连同其中媒体） */
  const deleteAlbum = useCallback(async (id: string) => {
    setError(null)
    try {
      if (supabase) {
        const { data: rows } = await supabase
          .from('media')
          .select('storage_path')
          .eq('album_id', id)
        for (const m of rows ?? []) {
          if (m.storage_path) await supabase.storage.from('media').remove([m.storage_path])
        }
        const { error: dmErr } = await supabase.from('media').delete().eq('album_id', id)
        if (dmErr) throw dmErr
        const { error } = await supabase.from('albums').delete().eq('id', id)
        if (error) throw error
      } else {
        const records = await idbGetByIndex<MediaRecord>(STORE_MEDIA, 'album_id', id)
        for (const r of records) {
          const url = URL.createObjectURL(r.blob)
          if (url.startsWith('blob:')) URL.revokeObjectURL(url)
          await idbDelete(STORE_MEDIA, r.id)
        }
        await idbDelete(STORE_ALBUMS, id)
      }
      setAlbums((prev) => prev.filter((a) => a.id !== id))
      setMedia((prev) => prev.filter((m) => m.album_id !== id))
    } catch (e) {
      setError(e instanceof Error ? e.message : '删除相册失败')
    }
  }, [])

  /** 上传媒体（照片/视频）到指定相册 */
  const uploadMedia = useCallback(
    async (albumId: string, files: FileList | File[]) => {
      const arr = Array.from(files)
      if (arr.length === 0) return
      setError(null)
      try {
        if (supabase) {
          const { data: authData } = await supabase.auth.getUser()
          const uid = authData.user?.id
          if (!uid) throw new Error('未登录，无法上传')
          for (const file of arr) {
            const type: MediaType = file.type.startsWith('video') ? 'video' : 'image'
            const path = `${uid}/${albumId}/${crypto.randomUUID()}-${file.name}`
            const { error: upErr } = await supabase.storage.from('media').upload(path, file)
            if (upErr) throw upErr
            const { data: pub } = supabase.storage.from('media').getPublicUrl(path)
            const { data, error } = await supabase
              .from('media')
              .insert({
                album_id: albumId,
                type,
                name: file.name,
                url: pub.publicUrl,
                storage_path: path,
              })
              .select()
              .single()
            if (error) throw error
            setMedia((prev) => [data as MediaItem, ...prev])
          }
        } else {
          for (const file of arr) {
            const type: MediaType = file.type.startsWith('video') ? 'video' : 'image'
            const id = crypto.randomUUID()
            const created_at = new Date().toISOString()
            const record: MediaRecord = {
              id,
              album_id: albumId,
              type,
              name: file.name,
              blob: file,
              created_at,
            }
            await idbPut(STORE_MEDIA, record)
            const url = URL.createObjectURL(file)
            objectUrls.current.push(url)
            setMedia((prev) => [
              { id, album_id: albumId, type, name: file.name, url, created_at },
              ...prev,
            ])
          }
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : '上传失败')
      }
    },
    [],
  )

  /** 删除单个媒体 */
  const deleteMedia = useCallback(async (item: MediaItem) => {
    setError(null)
    try {
      if (supabase) {
        if (item.storage_path) {
          await supabase.storage.from('media').remove([item.storage_path])
        }
        const { error } = await supabase.from('media').delete().eq('id', item.id)
        if (error) throw error
      } else {
        await idbDelete(STORE_MEDIA, item.id)
        if (item.url.startsWith('blob:')) URL.revokeObjectURL(item.url)
      }
      setMedia((prev) => prev.filter((m) => m.id !== item.id))
    } catch (e) {
      setError(e instanceof Error ? e.message : '删除媒体失败')
    }
  }, [])

  /** 若没有「未分类」相册则自动创建一个，返回其 id（用于直接上传时的兜底） */
  const ensureDefaultAlbum = useCallback(async (): Promise<string | null> => {
    const existing = albums.find((a) => a.name === '未分类')
    if (existing) return existing.id
    const created = await createAlbum('未分类')
    return created?.id ?? null
  }, [albums, createAlbum])

  return {
    albums,
    media,
    loading,
    error,
    isCloud: isSupabaseConfigured,
    refresh,
    createAlbum,
    deleteAlbum,
    uploadMedia,
    deleteMedia,
    ensureDefaultAlbum,
  }
}
