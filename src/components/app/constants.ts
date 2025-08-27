import { CheckCircle2, Calendar, Wallet, UserRound, BellRing, CalendarClock } from 'lucide-react'
import { MenuItem } from './types'

const getInvitationCount = () => {
  try {
    const raw = localStorage.getItem('invitations')
    const userId = localStorage.getItem('currentUserId')
    if (!raw || !userId) return 0
    const list = JSON.parse(raw)
    return list.filter((i: any) => Array.isArray(i.recipientIds) && i.recipientIds.includes(userId) && i.statusByUser && i.statusByUser[userId] === 'pending' && !(i.viewedBy && i.viewedBy[userId])).length
  } catch { return 0 }
}

export const createMenuItems = (
  todayIncompleteHabits: number,
  todayIncompleteTasks: number
): MenuItem[] => [
  {
    id: 'habits' as const,
    label: 'Трекер привычек',
    shortLabel: 'Привычки',
    icon: CheckCircle2,
    color: 'text-emerald-500',
    bgColor: 'bg-emerald-500/10',
    badge: todayIncompleteHabits > 0 ? todayIncompleteHabits.toString() : null,
    description: 'Формируйте полезные привычки'
  },
  {
    id: 'planner' as const,
    label: 'Планирование',
    shortLabel: 'Планы',
    icon: Calendar,
    color: 'text-blue-500',
    bgColor: 'bg-blue-500/10',
    badge: todayIncompleteTasks > 0 ? todayIncompleteTasks.toString() : null,
    description: 'Организуйте свой день'
  },
  {
    id: 'scheduler' as const,
    label: 'Планировщик встреч',
    shortLabel: 'Встречи',
    icon: CalendarClock,
    color: 'text-teal-500',
    bgColor: 'bg-teal-500/10',
    badge: null,
    description: 'Найдите общее свободное время'
  },
  {
    id: 'invitations' as const,
    label: 'Мои приглашения',
    shortLabel: 'Пригл.',
    icon: BellRing,
    color: 'text-rose-500',
    bgColor: 'bg-rose-500/10',
    badge: (() => { const c = getInvitationCount(); return c > 0 ? String(c) : null })(),
    description: 'Уведомления и ответы'
  },
  {
    id: 'finance' as const,
    label: 'Финансы',
    shortLabel: 'Финансы',
    icon: Wallet,
    color: 'text-purple-500',
    bgColor: 'bg-purple-500/10',
    badge: null,
    description: 'Контролируйте бюджет'
  },
  {
    id: 'profile' as const,
    label: 'Профиль',
    shortLabel: 'Профиль',
    icon: UserRound,
    color: 'text-sky-500',
    bgColor: 'bg-sky-500/10',
    badge: null,
    description: 'Настройки и расписание'
  }
]