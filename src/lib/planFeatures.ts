import { PlanType } from '../types/database.types'

export interface PlanFeatures {
  maxTasks: number
  canUseRecurring: boolean
  canUseContacts: boolean
  canUseMetrics: boolean
  canUseSprints: boolean
  canUseEvidence: boolean
  canUseTeams: boolean
}

export function getPlanFeatures(plan: PlanType): PlanFeatures {
  const isPro = plan === 'pro' || plan === 'business'
  return {
    maxTasks:        plan === 'free' ? 15 : Infinity,
    canUseRecurring: isPro,
    canUseContacts:  isPro,
    canUseMetrics:   isPro,
    canUseSprints:   isPro,
    canUseEvidence:  isPro,
    canUseTeams:     plan === 'business',
  }
}

export const PLAN_LABELS: Record<PlanType, string> = {
  free: 'Free',
  pro: 'Pro ⚡',
  business: 'Business',
}

export const PLAN_FEATURES_LIST: Record<'pro' | 'business', string[]> = {
  pro: [
    'Tareas ilimitadas',
    'Tareas recurrentes',
    'Contactos',
    'Métricas y analíticas',
    'Sprints / Scrum',
    'Envío de evidencia por WhatsApp',
  ],
  business: [
    'Todo lo del plan Pro',
    'Equipos (invitar miembros)',
    'Métricas del equipo',
    'Gestión de roles',
  ],
}
