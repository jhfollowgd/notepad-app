import { useCallback, useEffect, useState } from 'react'
import type { User } from '@supabase/supabase-js'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'

/** 把 Supabase Auth 的英文报错翻译成友好的中文提示 */
function translateAuthError(message: string): string {
  const msg = message.toLowerCase()
  if (msg.includes('invalid login credentials'))
    return '邮箱或密码不正确。如果你还没注册过（或之前注册时连接配置有误），请先切换到「注册」标签创建账号'
  if (msg.includes('email not confirmed'))
    return '邮箱尚未验证，请到邮箱点击验证链接；或在 Supabase 控制台 Authentication → Providers → Email 中关闭 "Confirm email" 后重新注册'
  if (msg.includes('user already registered'))
    return '该邮箱已注册过，请直接登录；忘记密码可在 Supabase 控制台 Authentication → Users 中重置'
  if (msg.includes('password should be at least'))
    return '密码太短，至少需要 6 位'
  if (msg.includes('invalid email') || msg.includes('valid email'))
    return '邮箱格式不正确'
  if (msg.includes('rate limit') || msg.includes('too many requests'))
    return '操作过于频繁，请稍后再试'
  if (msg.includes('signups not allowed'))
    return '该 Supabase 项目已关闭注册，请在控制台 Authentication 设置中开启'
  return message
}

export function useAuth() {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(isSupabaseConfigured)

  useEffect(() => {
    if (!supabase) {
      setLoading(false)
      return
    }
    void supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null)
      setLoading(false)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  const signIn = useCallback(async (email: string, password: string) => {
    if (!supabase) return { error: '未配置 Supabase' }
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    return { error: error ? translateAuthError(error.message) : null }
  }, [])

  const signUp = useCallback(async (email: string, password: string) => {
    if (!supabase) return { error: '未配置 Supabase', needConfirm: false }
    const { data, error } = await supabase.auth.signUp({ email, password })
    if (error) return { error: translateAuthError(error.message), needConfirm: false }
    // 若项目开启了邮箱验证，注册后不会立即产生 session
    return { error: null, needConfirm: !data.session }
  }, [])

  const signOut = useCallback(async () => {
    if (supabase) await supabase.auth.signOut()
  }, [])

  return { user, loading, signIn, signUp, signOut, isCloud: isSupabaseConfigured }
}
