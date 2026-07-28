import { useState } from 'react'
import { Loader2, PlugZap } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  getStoredConfig,
  saveConfig,
  clearConfig,
  testConnection,
  normalizeSupabaseUrl,
} from '@/lib/supabase'

interface ConnectDialogProps {
  open: boolean
  onClose: () => void
}

/**
 * Supabase 连接设置弹窗。
 * 配置保存在浏览器 localStorage，保存后刷新页面生效 —— 静态部署也能随时切换项目。
 */
export function ConnectDialog({ open, onClose }: ConnectDialogProps) {
  const stored = getStoredConfig()
  const [url, setUrl] = useState(stored?.url ?? '')
  const [anonKey, setAnonKey] = useState(stored?.anonKey ?? '')
  const [testing, setTesting] = useState(false)
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)

  const handleSave = async () => {
    const key = anonKey.trim()
    const { url: normalized, hint } = normalizeSupabaseUrl(url)
    if (!normalized) {
      setMessage({ ok: false, text: hint ?? 'URL 格式不正确' })
      return
    }
    if (!key) {
      setMessage({ ok: false, text: '请填写 anon public key' })
      return
    }
    if (normalized !== url.trim()) setUrl(normalized)

    const cfg = { url: normalized, anonKey: key }
    setTesting(true)
    setMessage(null)
    const result = await testConnection(cfg)
    setTesting(false)
    const text = hint && result.ok ? `${hint}；${result.message}` : result.message
    setMessage({ ok: result.ok, text })
    if (result.ok) {
      saveConfig(cfg)
      setTimeout(() => window.location.reload(), 800)
    }
  }

  const handleDisconnect = () => {
    clearConfig()
    window.location.reload()
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <PlugZap className="h-5 w-5 text-indigo-600" /> 连接 Supabase
          </DialogTitle>
          <DialogDescription>
            在 Supabase 控制台 → Project Settings → API 中获取以下信息。配置仅保存在当前浏览器中。
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="sb-url">Project URL</Label>
            <Input
              id="sb-url"
              placeholder="https://xxxx.supabase.co"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sb-key">anon public key</Label>
            <Input
              id="sb-key"
              placeholder="eyJhbGciOi..."
              value={anonKey}
              onChange={(e) => setAnonKey(e.target.value)}
            />
          </div>
          {message && (
            <p className={`text-sm ${message.ok ? 'text-emerald-600' : 'text-red-600'}`}>
              {message.ok ? '✓ ' : '✕ '}
              {message.text}
              {message.ok && '，页面即将刷新…'}
            </p>
          )}
        </div>

        <DialogFooter className="gap-2 sm:justify-between">
          {stored ? (
            <Button variant="outline" className="text-red-600" onClick={handleDisconnect}>
              断开连接（回到本地模式）
            </Button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Button variant="outline" onClick={onClose} disabled={testing}>
              取消
            </Button>
            <Button onClick={handleSave} disabled={testing} className="bg-indigo-600 hover:bg-indigo-700">
              {testing && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}
              测试并保存
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
