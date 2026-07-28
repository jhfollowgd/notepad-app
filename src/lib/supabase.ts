import { createClient, type SupabaseClient } from '@supabase/supabase-js'

/**
 * Supabase 连接配置有两个来源（优先级从高到低）：
 * 1. 运行时配置：用户在页面「连接设置」中填写，保存在 localStorage —— 部署后无需重新构建
 * 2. 构建时环境变量：VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY
 */

const CONFIG_KEY = 'cloud-notepad-supabase-config'

export interface SupabaseConfig {
  url: string
  anonKey: string
}

export function getStoredConfig(): SupabaseConfig | null {
  try {
    const raw = localStorage.getItem(CONFIG_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as SupabaseConfig
    if (parsed.url && parsed.anonKey) return parsed
    return null
  } catch {
    return null
  }
}

export function saveConfig(config: SupabaseConfig) {
  localStorage.setItem(CONFIG_KEY, JSON.stringify(config))
}

export function clearConfig() {
  localStorage.removeItem(CONFIG_KEY)
}

function resolveConfig(): SupabaseConfig | null {
  const stored = getStoredConfig()
  if (stored) {
    // 对历史保存的配置也做一次纠正（例如旧版本存入了带路径/无协议的 URL）
    const { url } = normalizeSupabaseUrl(stored.url)
    if (url) {
      if (url !== stored.url) saveConfig({ url, anonKey: stored.anonKey })
      return { url, anonKey: stored.anonKey }
    }
    return null
  }

  const envUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined
  const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
  if (envUrl && envKey) return { url: envUrl, anonKey: envKey }

  return null
}

const config = resolveConfig()

/** 是否已配置 Supabase（未配置时应用会自动降级为浏览器本地存储，且无需登录） */
export const isSupabaseConfigured = Boolean(config)

export const supabase: SupabaseClient | null = config
  ? createClient(config.url, config.anonKey)
  : null

/**
 * 规范化用户输入的 Supabase URL：
 * - 自动补全 https://
 * - 去掉多余的路径 / 参数（例如误填了 dashboard 链接）
 * 返回 null 表示无法解析。
 */
export function normalizeSupabaseUrl(input: string): { url: string | null; hint: string | null } {
  let raw = input.trim()
  if (!raw) return { url: null, hint: '请填写 Project URL' }
  if (!/^https?:\/\//i.test(raw)) raw = `https://${raw}`
  try {
    const u = new URL(raw)
    // 误填控制台地址：https://supabase.com/dashboard/project/xxxx
    if (/(^|\.)supabase\.com$/i.test(u.hostname)) {
      const m = u.pathname.match(/\/project\/([a-z0-9]{15,})/i)
      if (m) {
        return {
          url: `https://${m[1]}.supabase.co`,
          hint: '检测到你填的是控制台地址，已自动转换为项目 API 地址',
        }
      }
      return {
        url: null,
        hint: '这是 Supabase 官网/控制台地址，请到 Project Settings → API 复制形如 https://xxxx.supabase.co 的 Project URL',
      }
    }
    return { url: u.origin, hint: null }
  } catch {
    return { url: null, hint: 'URL 格式不正确，应形如 https://xxxx.supabase.co' }
  }
}

/** 校验一组配置是否可以连通 Supabase（用于连接设置弹窗的「测试连接」） */
export async function testConnection(cfg: SupabaseConfig): Promise<{ ok: boolean; message: string }> {
  try {
    // 直接探测 Auth 服务健康接口，能同时验证 URL 与 anon key
    const res = await fetch(`${cfg.url}/auth/v1/health`, {
      headers: { apikey: cfg.anonKey },
    })
    const text = await res.text()
    try {
      JSON.parse(text)
    } catch {
      return { ok: false, message: '该地址不是有效的 Supabase 项目 API 地址，请检查 Project URL' }
    }
    if (res.status === 401 || res.status === 403) {
      return { ok: false, message: 'anon key 无效，请到 Project Settings → API 重新复制 anon public key' }
    }
    if (!res.ok) {
      return { ok: false, message: `连接失败（HTTP ${res.status}），请检查 URL 和 anon key` }
    }
    return { ok: true, message: '连接成功' }
  } catch {
    return { ok: false, message: '无法连接，请检查 URL 是否正确、网络是否可达' }
  }
}
