export interface Task {
  id: string
  title: string
  description: string
  completed: boolean
  priority: 'low' | 'medium' | 'high'
  category: 'work' | 'personal' | 'health' | 'learning' | 'services' | 'expenses' | 'other'
  dueTime?: string
  dueDate: Date
  createdAt: Date
  order: number
  // Поля для услуг
  clientName?: string
  serviceName?: string
  serviceDescription?: string
  servicePrice?: number
  serviceDuration?: number // в минутах
  clientPhone?: string
  clientSocial?: string
  // Поля для запланированных трат
  expenseName?: string
  expenseDescription?: string
  expenseAmount?: number
  expenseCategory?: string
  expenseLocation?: string
  // Поле для отслеживания транзакций
  transactionCreated?: boolean
}

export type ViewMode = 'day' | 'week' | 'month' | 'year'

export interface DraggableTaskProps {
  task: Task
  index: number
  moveTask: (dragIndex: number, hoverIndex: number) => void
  onToggleComplete: (id: string) => void
  onEdit: (task: Task) => void
  onDelete: (id: string) => void
}

export interface CalendarProps {
  selectedDate: Date
  tasks: Task[]
  onDateSelect: (date: Date) => void
}

export interface YearCalendarProps extends CalendarProps {
  year: number
}

export interface NewTaskState {
  title: string
  description: string
  priority: keyof typeof import('./constants').PRIORITIES
  category: keyof typeof import('./constants').CATEGORIES
  dueTime: string
  dueDate: string
  // Поля для услуг
  clientName: string
  serviceName: string
  serviceDescription: string
  servicePrice: string
  serviceDuration: string
  clientPhone: string
  clientSocial: string
  // Поля для запланированных трат
  expenseName: string
  expenseDescription: string
  expenseAmount: string
  expenseCategory: string
  expenseLocation: string
}