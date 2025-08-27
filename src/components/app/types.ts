export type ActiveSection = 'habits' | 'planner' | 'finance' | 'scheduler' | 'profile' | 'invitations'

export interface Habit {
  id: string
  completedDates: Date[]
  [key: string]: any
}

export interface Task {
  id: string
  completed: boolean
  dueDate: Date
  [key: string]: any
}

export interface MenuItem {
  id: ActiveSection
  label: string
  shortLabel: string
  icon: any
  color: string
  bgColor: string
  badge: string | null
  description: string
}