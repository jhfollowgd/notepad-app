export type MediaType = 'image' | 'video'

export interface Album {
  id: string
  name: string
  created_at: string
}

export interface MediaItem {
  id: string
  album_id: string
  type: MediaType
  name: string
  url: string // 用于 <img>/<video> 展示：云端为公开地址，本地为 object URL
  storage_path?: string // 仅云端：Storage 中的路径
  created_at: string
}

/** 本地 IndexedDB 中保存的媒体记录（含二进制本体） */
export interface MediaRecord {
  id: string
  album_id: string
  type: MediaType
  name: string
  blob: Blob
  created_at: string
}
