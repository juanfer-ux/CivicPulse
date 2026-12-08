import type { AppRole } from '@/lib/auth'

export const ROLE_LABELS: Record<AppRole, string> = {
  super_admin: 'Super Admin',
  locality_admin: 'Locality (Zone) Admin',
  specialist_operator: 'Specialist Operator',
}
