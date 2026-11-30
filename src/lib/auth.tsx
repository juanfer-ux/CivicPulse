import { warmDashboardData } from '@/lib/incidents'
import { warmProblems } from '@/lib/problems'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { arrivedByRecovery, supabase } from '@/lib/supabase'
import { capitalizeName } from '@/lib/utils'

/** The three active roles. Permissions per role live in the database (role_permissions); see docs/roles-and-permissions.md. */
export type AppRole = 'super_admin' | 'locality_admin' | 'specialist_operator'

/** Actions a role may be allowed. Mirrors role_permissions.action. */
export type Action =
  | 'view_incidents'
  | 'view_media'
  | 'ask_agent'
  | 'propose_recommendation'
  | 'decide_recommendation'
  | 'escalate_recommendation'
  | 'review_escalations'
  | 'assign_incidents'
  | 'view_team'
  | 'view_audit_own'
  | 'view_audit_all'
  | 'manage_users'
  | 'manage_settings'

export interface Profile {
  full_name: string | null
  role: AppRole | null
  is_active: boolean
}

interface AuthState {
  /** undefined while the first session check is running */
  session: Session | null | undefined
  /** undefined while loading, null if the row is missing */
  profile: Profile | null | undefined
  /** True if the user's role allows the action. The database enforces it; this only drives the screen. */
  can: (action: Action) => boolean
  signOut: () => Promise<void>
  /** True for an invited person who has not chosen a password yet (checked on every visit), and after a "forgot password" link. */
  needsPassword: boolean
  passwordSet: () => void
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  const [fetched, setFetched] = useState<{ id: string; data: Profile | null } | null>(null)
  const [recovering, setRecovering] = useState(arrivedByRecovery)
  const [fetchedPerms, setFetchedPerms] = useState<{ role: AppRole; actions: Set<string> } | null>(null)

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next))
    return () => data.subscription.unsubscribe()
  }, [])

  const userId = session?.user.id
  useEffect(() => {
    if (!userId) return
    warmDashboardData() // the dashboard's reads start now, not after the profile, the permissions and the app chunk (speed check, 2026-11-17)
    warmProblems()
  }, [userId])
  useEffect(() => {
    if (!userId) return
    let stale = false
    supabase
      .from('profiles')
      .select('full_name, role, is_active')
      .eq('id', userId)
      .maybeSingle()
      .then(({ data }) => {
        if (!stale) setFetched({ id: userId, data: data && { ...data, full_name: data.full_name && capitalizeName(data.full_name) } })
      })
    return () => {
      stale = true
    }
  }, [userId])

  // Derived, so a different user never sees the previous user's profile.
  const profile: Profile | null | undefined =
    session === undefined ? undefined : !userId ? null : fetched?.id === userId ? fetched.data : undefined

  const role = profile?.role ?? null
  useEffect(() => {
    if (!role) return
    let stale = false
    supabase
      .from('role_permissions')
      .select('action')
      .eq('role', role)
      .then(({ data }) => {
        if (!stale) setFetchedPerms({ role, actions: new Set((data ?? []).map((r) => r.action as string)) })
      })
    return () => {
      stale = true
    }
  }, [role])
  const permissions = role && fetchedPerms?.role === role ? fetchedPerms.actions : undefined
  const can = (action: Action) => permissions?.has(action) ?? false

  // The invite function marks the account (invited); setting a password marks it done (password_set). It follows the account, not the one-time link.
  const meta = session?.user.user_metadata
  const needsPassword = recovering || (meta?.invited === true && meta?.password_set !== true)

  const signOut = async () => {
    await supabase.auth.signOut()
  }

  return <AuthContext value={{ session, profile, can, signOut, needsPassword, passwordSet: () => setRecovering(false) }}>{children}</AuthContext>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
