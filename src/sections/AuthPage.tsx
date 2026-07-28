import { useState } from 'react'
import { Loader2, NotebookPen, Settings } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

interface AuthPageProps {
  onSignIn: (email: string, password: string) => Promise<{ error: string | null }>
  onSignUp: (email: string, password: string) => Promise<{ error: string | null; needConfirm: boolean }>
  onOpenSettings: () => void
}

export function AuthPage({ onSignIn, onSignUp, onOpenSettings }: AuthPageProps) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null)

  const submit = async (mode: 'signin' | 'signup') => {
    if (!email.trim() || password.length < 6) {
      setNotice({ ok: false, text: '请输入邮箱，密码至少 6 位' })
      return
    }
    setBusy(true)
    setNotice(null)
    try {
      if (mode === 'signin') {
        const { error } = await onSignIn(email.trim(), password)
        if (error) setNotice({ ok: false, text: error })
      } else {
        const { error, needConfirm } = await onSignUp(email.trim(), password)
        if (error) setNotice({ ok: false, text: error })
        else if (needConfirm)
          setNotice({ ok: true, text: '注册成功！请到邮箱点击验证链接后再登录' })
        else setNotice({ ok: true, text: '注册成功，已自动登录' })
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-slate-50 to-slate-100 px-4">
      <Card className="w-full max-w-md shadow-lg">
        <CardHeader className="text-center">
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-600">
            <NotebookPen className="h-6 w-6 text-white" />
          </div>
          <CardTitle className="text-xl">云端记事本</CardTitle>
          <CardDescription>登录后你的笔记将安全同步到云端，仅自己可见</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="signin">
            <TabsList className="mb-4 grid w-full grid-cols-2">
              <TabsTrigger value="signin">登录</TabsTrigger>
              <TabsTrigger value="signup">注册</TabsTrigger>
            </TabsList>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="email">邮箱</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="password">密码</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="至少 6 位"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                />
              </div>

              {notice && (
                <p className={`text-sm ${notice.ok ? 'text-emerald-600' : 'text-red-600'}`}>
                  {notice.text}
                </p>
              )}

              <TabsContent value="signin" className="mt-0">
                <Button
                  className="w-full bg-indigo-600 hover:bg-indigo-700"
                  disabled={busy}
                  onClick={() => void submit('signin')}
                >
                  {busy && <Loader2 className="mr-1 h-4 w-4 animate-spin" />} 登录
                </Button>
              </TabsContent>
              <TabsContent value="signup" className="mt-0">
                <Button
                  className="w-full bg-indigo-600 hover:bg-indigo-700"
                  disabled={busy}
                  onClick={() => void submit('signup')}
                >
                  {busy && <Loader2 className="mr-1 h-4 w-4 animate-spin" />} 注册
                </Button>
              </TabsContent>
            </div>
          </Tabs>

          <button
            type="button"
            className="mt-6 flex w-full items-center justify-center gap-1 text-xs text-gray-400 transition-colors hover:text-gray-600"
            onClick={onOpenSettings}
          >
            <Settings className="h-3 w-3" /> Supabase 连接设置
          </button>
        </CardContent>
      </Card>
    </div>
  )
}
