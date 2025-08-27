import { format, startOfWeek, endOfWeek, addDays, isSameDay, isSameWeek, isSameMonth, parseISO } from 'date-fns'
import { ru } from 'date-fns/locale'
import { Task, ViewMode } from './types'

export const getWeekDays = (selectedDate: Date) => {
  const start = startOfWeek(selectedDate, { weekStartsOn: 1 })
  return Array.from({ length: 7 }, (_, i) => addDays(start, i))
}

export const getDateRangeText = (selectedDate: Date, viewMode: ViewMode) => {
  switch (viewMode) {
    case 'day':
      return format(selectedDate, 'EEEE, d MMMM yyyy', { locale: ru })
    case 'week':
      const weekStart = startOfWeek(selectedDate, { weekStartsOn: 1 })
      const weekEnd = endOfWeek(selectedDate, { weekStartsOn: 1 })
      return `${format(weekStart, 'd MMM', { locale: ru })} - ${format(weekEnd, 'd MMM yyyy', { locale: ru })}`
    case 'month':
      return format(selectedDate, 'MMMM yyyy', { locale: ru })
    case 'year':
      return format(selectedDate, 'yyyy', { locale: ru })
    default:
      return ''
  }
}

export const getFilteredTasks = (tasks: Task[], selectedDate: Date, viewMode: ViewMode) => {
  return tasks.filter(task => {
    switch (viewMode) {
      case 'day':
        return isSameDay(task.dueDate, selectedDate)
      case 'week':
        return isSameWeek(task.dueDate, selectedDate, { weekStartsOn: 1 })
      case 'month':
        return isSameMonth(task.dueDate, selectedDate)
      case 'year':
        return task.dueDate.getFullYear() === selectedDate.getFullYear()
      default:
        return true
    }
  }).sort((a, b) => a.order - b.order)
}

export const createTaskFromFormData = (formData: any, tasks: Task[]) => {
  const isService = formData.category === 'services'
  const isExpense = formData.category === 'expenses'

  const task: Task = {
    id: Date.now().toString(),
    title: isService ? `Услуга: ${formData.serviceName}` : 
           isExpense ? `Трата: ${formData.expenseName}` : formData.title,
    description: isService || isExpense ? '' : formData.description,
    priority: formData.priority,
    category: formData.category,
    dueTime: formData.dueTime,
    dueDate: parseISO(formData.dueDate),
    completed: false,
    createdAt: new Date(),
    order: tasks.length,
    transactionCreated: false, // Инициализируем как false
    // Поля для услуг
    ...(isService && {
      clientName: formData.clientName,
      serviceName: formData.serviceName,
      serviceDescription: formData.serviceDescription,
      servicePrice: formData.servicePrice ? parseFloat(formData.servicePrice) : undefined,
      serviceDuration: parseInt(formData.serviceDuration),
      clientPhone: formData.clientPhone,
      clientSocial: formData.clientSocial
    }),
    // Поля для запланированных трат
    ...(isExpense && {
      expenseName: formData.expenseName,
      expenseDescription: formData.expenseDescription,
      expenseAmount: formData.expenseAmount ? parseFloat(formData.expenseAmount) : undefined,
      expenseCategory: formData.expenseCategory,
      expenseLocation: formData.expenseLocation
    })
  }

  return task
}

// Генерация предсказуемого ID транзакции на основе ID задачи
export const getTransactionIdForTask = (taskId: string, taskCategory: 'services' | 'expenses') => {
  return `task-${taskCategory}-${taskId}`
}

export const createTransactionFromTask = (task: Task) => {
  if (task.category === 'services' && task.servicePrice) {
    return {
      id: getTransactionIdForTask(task.id, 'services'),
      amount: task.servicePrice,
      category: 'freelance',
      description: `Услуга: ${task.serviceName || task.title} для ${task.clientName}`,
      type: 'income',
      date: new Date().toISOString(),
      createdAt: new Date().toISOString()
    }
  }

  if (task.category === 'expenses' && task.expenseAmount) {
    return {
      id: getTransactionIdForTask(task.id, 'expenses'),
      amount: task.expenseAmount,
      category: task.expenseCategory || 'other',
      description: `Запланированная трата: ${task.expenseName || task.title}${task.expenseLocation ? ` в ${task.expenseLocation}` : ''}`,
      type: 'expense',
      date: new Date().toISOString(),
      createdAt: new Date().toISOString()
    }
  }

  return null
}

// Добавление транзакции в localStorage
export const addTransactionToStorage = (transaction: any) => {
  const transactions = JSON.parse(localStorage.getItem('transactions') || '[]')
  
  // Проверяем, не существует ли уже транзакция с таким ID
  const existingIndex = transactions.findIndex((t: any) => t.id === transaction.id)
  
  if (existingIndex === -1) {
    transactions.push(transaction)
    localStorage.setItem('transactions', JSON.stringify(transactions))
    return true
  }
  
  return false // Транзакция уже существует
}

// Удаление транзакции из localStorage по ID задачи
export const removeTransactionByTaskId = (taskId: string, taskCategory: 'services' | 'expenses') => {
  const transactions = JSON.parse(localStorage.getItem('transactions') || '[]')
  const transactionId = getTransactionIdForTask(taskId, taskCategory)
  
  const filteredTransactions = transactions.filter((t: any) => t.id !== transactionId)
  
  if (filteredTransactions.length !== transactions.length) {
    localStorage.setItem('transactions', JSON.stringify(filteredTransactions))
    return true // Транзакция была удалена
  }
  
  return false // Транзакция не была найдена
}

// Проверка существования транзакции для задачи
export const hasTransactionForTask = (taskId: string, taskCategory: 'services' | 'expenses') => {
  const transactions = JSON.parse(localStorage.getItem('transactions') || '[]')
  const transactionId = getTransactionIdForTask(taskId, taskCategory)
  
  return transactions.some((t: any) => t.id === transactionId)
}

// Синхронизация состояния транзакций с задачами
export const syncTaskTransactionStatus = (task: Task): Task => {
  if (task.category === 'services' || task.category === 'expenses') {
    const hasTransaction = hasTransactionForTask(task.id, task.category)
    return {
      ...task,
      transactionCreated: hasTransaction
    }
  }
  
  return task
}