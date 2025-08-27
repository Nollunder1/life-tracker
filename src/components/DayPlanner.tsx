import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { DndProvider } from 'react-dnd'
import { HTML5Backend } from 'react-dnd-html5-backend'
import { TouchBackend } from 'react-dnd-touch-backend'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Textarea } from './ui/textarea'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select'
import { 
  Plus, 
  Clock, 
  Tag, 
  CheckCircle2, 
  Circle, 
  ChevronLeft,
  ChevronRight,
  Users,
  Wallet,
  Star,
  CreditCard
} from 'lucide-react'
import { format,  addDays, addWeeks, addMonths, addYears, subDays, subWeeks, subMonths, subYears, isSameDay, getYear } from 'date-fns'
import { ru } from 'date-fns/locale'

// Импорты наших модулей
import { PRIORITIES, CATEGORIES, EXPENSE_CATEGORIES } from './planner/constants'
import { Task, ViewMode, NewTaskState } from './planner/types'
import { DraggableTask } from './planner/DraggableTask'
import { YearCalendar } from './planner/YearCalendar'
import { MonthCalendar } from './planner/MonthCalendar'
import { 
  getWeekDays, 
  getDateRangeText, 
  getFilteredTasks, 
  createTaskFromFormData, 
  createTransactionFromTask,
  addTransactionToStorage,
  removeTransactionByTaskId,
  syncTaskTransactionStatus
} from './planner/utils'

// Хук для определения мобильного устройства
function useIsMobile() {
  const [isMobile, setIsMobile] = useState(false)
  
  useEffect(() => {
    const checkDevice = () => {
      setIsMobile(window.innerWidth < 768)
    }
    
    checkDevice()
    window.addEventListener('resize', checkDevice)
    
    return () => window.removeEventListener('resize', checkDevice)
  }, [])
  
  return isMobile
}

export function DayPlanner() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [selectedDate, setSelectedDate] = useState<Date>(new Date())
  const [viewMode, setViewMode] = useState<ViewMode>('day')
  const [isAddTaskDialogOpen, setIsAddTaskDialogOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const isMobile = useIsMobile()
  
  const [newTask, setNewTask] = useState<NewTaskState>({
    title: '',
    description: '',
    priority: 'medium',
    category: 'work',
    dueTime: '',
    dueDate: format(selectedDate, 'yyyy-MM-dd'),
    clientName: '',
    serviceName: '',
    serviceDescription: '',
    servicePrice: '',
    serviceDuration: '60',
    clientPhone: '',
    clientSocial: '',
    expenseName: '',
    expenseDescription: '',
    expenseAmount: '',
    expenseCategory: 'other',
    expenseLocation: ''
  })

  // Обновляем дату по умолчанию при изменении выбранной даты
  useEffect(() => {
    setNewTask(prev => ({
      ...prev,
      dueDate: format(selectedDate, 'yyyy-MM-dd')
    }))
  }, [selectedDate])

  // Загрузка данных из localStorage
  useEffect(() => {
    const savedTasks = localStorage.getItem('tasks')
    
    if (savedTasks) {
      const parsed = JSON.parse(savedTasks)
      const loadedTasks = parsed.map((t: any) => ({
        ...t,
        dueDate: new Date(t.dueDate),
        createdAt: new Date(t.createdAt),
        // Синхронизируем статус транзакций при загрузке
        transactionCreated: t.transactionCreated || false
      }))
      
      // Синхронизируем состояние транзакций со всеми задачами
      const syncedTasks = loadedTasks.map(syncTaskTransactionStatus)
      setTasks(syncedTasks)
    }
  }, [])

  // Сохранение в localStorage
  useEffect(() => {
    localStorage.setItem('tasks', JSON.stringify(tasks))
  }, [tasks])

  const resetNewTask = () => {
    setNewTask({
      title: '',
      description: '',
      priority: 'medium',
      category: 'work',
      dueTime: '',
      dueDate: format(selectedDate, 'yyyy-MM-dd'),
      clientName: '',
      serviceName: '',
      serviceDescription: '',
      servicePrice: '',
      serviceDuration: '60',
      clientPhone: '',
      clientSocial: '',
      expenseName: '',
      expenseDescription: '',
      expenseAmount: '',
      expenseCategory: 'other',
      expenseLocation: ''
    })
  }

  const addTask = () => {
    const isService = newTask.category === 'services'
    const isExpense = newTask.category === 'expenses'
    
    if (isService) {
      if (!newTask.clientName.trim() || !newTask.serviceName.trim()) return
    } else if (isExpense) {
      if (!newTask.expenseName.trim()) return
    } else {
      if (!newTask.title.trim()) return
    }

    const task = createTaskFromFormData(newTask, tasks)
    setTasks(prev => [...prev, task])
    resetNewTask()
    setIsAddTaskDialogOpen(false)
  }

  const updateTask = () => {
    if (!editingTask) return
    
    const isService = newTask.category === 'services'
    const isExpense = newTask.category === 'expenses'
    
    if (isService) {
      if (!newTask.clientName.trim() || !newTask.serviceName.trim()) return
    } else if (isExpense) {
      if (!newTask.expenseName.trim()) return
    } else {
      if (!newTask.title.trim()) return
    }

    const updatedTask = createTaskFromFormData(newTask, tasks)
    setTasks(prev => prev.map(task => 
      task.id === editingTask.id 
        ? { 
            ...updatedTask, 
            id: editingTask.id, 
            order: task.order,
            transactionCreated: task.transactionCreated // Сохраняем статус транзакции
          } 
        : task
    ))
    
    setEditingTask(null)
    resetNewTask()
  }

  const deleteTask = (id: string) => {
    // Сначала найдем задачу, чтобы удалить связанную транзакцию
    const taskToDelete = tasks.find(t => t.id === id)
    if (taskToDelete && (taskToDelete.category === 'services' || taskToDelete.category === 'expenses')) {
      removeTransactionByTaskId(taskToDelete.id, taskToDelete.category)
    }
    
    setTasks(prev => prev.filter(t => t.id !== id))
  }

  const toggleTaskComplete = (id: string) => {
    setTasks(prev => prev.map(task => {
      if (task.id === id) {
        const newCompletedState = !task.completed
        let updatedTask = { ...task, completed: newCompletedState }
        
        // Обрабатываем транзакции только для услуг и запланированных трат
        if (task.category === 'services' || task.category === 'expenses') {
          if (newCompletedState) {
            // Задача выполняется - создаем транзакцию если её нет
            const transaction = createTransactionFromTask(task)
            if (transaction) {
              const added = addTransactionToStorage(transaction)
              if (added) {
                updatedTask.transactionCreated = true
              }
            }
          } else {
            // Задача снимается с выполнения - удаляем транзакцию если она есть
            const removed = removeTransactionByTaskId(task.id, task.category)
            if (removed) {
              updatedTask.transactionCreated = false
            }
          }
        }
        
        return updatedTask
      }
      return task
    }))
  }

  const moveTask = (dragIndex: number, hoverIndex: number) => {
    const filteredTasks = getFilteredTasks(tasks, selectedDate, viewMode)
    const draggedTask = filteredTasks[dragIndex]
    const allTasks = [...tasks]
    
    // Находим реальные индексы в массиве tasks
    const realDragIndex = allTasks.findIndex(t => t.id === draggedTask.id)
    const realHoverTask = filteredTasks[hoverIndex]
    const realHoverIndex = allTasks.findIndex(t => t.id === realHoverTask.id)
    
    const newTasks = [...allTasks]
    newTasks.splice(realDragIndex, 1)
    newTasks.splice(realHoverIndex, 0, draggedTask)
    
    // Обновляем порядок
    const updatedTasks = newTasks.map((task, index) => ({
      ...task,
      order: index
    }))
    
    setTasks(updatedTasks)
  }

  const handleEditTask = (task: Task) => {
    setEditingTask(task)
    const isService = task.category === 'services'
    const isExpense = task.category === 'expenses'
    
    setNewTask({
      title: isService || isExpense ? '' : task.title,
      description: task.description,
      priority: task.priority,
      category: task.category,
      dueTime: task.dueTime || '',
      dueDate: format(task.dueDate, 'yyyy-MM-dd'),
      clientName: task.clientName || '',
      serviceName: task.serviceName || '',
      serviceDescription: task.serviceDescription || '',
      servicePrice: task.servicePrice?.toString() || '',
      serviceDuration: task.serviceDuration?.toString() || '60',
      clientPhone: task.clientPhone || '',
      clientSocial: task.clientSocial || '',
      expenseName: task.expenseName || '',
      expenseDescription: task.expenseDescription || '',
      expenseAmount: task.expenseAmount?.toString() || '',
      expenseCategory: task.expenseCategory || 'other',
      expenseLocation: task.expenseLocation || ''
    })
  }

  const navigateDate = (direction: 'prev' | 'next') => {
    switch (viewMode) {
      case 'day':
        setSelectedDate(prev => direction === 'next' ? addDays(prev, 1) : subDays(prev, 1))
        break
      case 'week':
        setSelectedDate(prev => direction === 'next' ? addWeeks(prev, 1) : subWeeks(prev, 1))
        break
      case 'month':
        setSelectedDate(prev => direction === 'next' ? addMonths(prev, 1) : subMonths(prev, 1))
        break
      case 'year':
        setSelectedDate(prev => direction === 'next' ? addYears(prev, 1) : subYears(prev, 1))
        break
    }
  }

  const filteredTasks = getFilteredTasks(tasks, selectedDate, viewMode)
  const completedTasks = filteredTasks.filter(t => t.completed).length
  const totalTasks = filteredTasks.length
  const serviceTasks = filteredTasks.filter(t => t.category === 'services')
  const expenseTasks = filteredTasks.filter(t => t.category === 'expenses')
  const serviceRevenue = serviceTasks.filter(s => s.completed).reduce((sum, s) => sum + (s.servicePrice || 0), 0)
  const plannedExpenses = expenseTasks.reduce((sum, e) => sum + (e.expenseAmount || 0), 0)

  // Выбираем backend для drag and drop в зависимости от устройства
  const dndBackend = isMobile ? TouchBackend : HTML5Backend

  return (
    <DndProvider backend={dndBackend}>
      <div className="p-3 sm:p-6 max-w-7xl mx-auto space-y-4 sm:space-y-6">
        {/* Header */}
        <div className="flex flex-col space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex-1">
              <h2 className="text-xl sm:text-2xl font-bold text-gradient">Планирование</h2>
              <p className="text-sm sm:text-base text-muted-foreground">{getDateRangeText(selectedDate, viewMode)}</p>
            </div>
            
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
              {/* View Mode Selector */}
              <div className="flex items-center gap-1 p-1 bg-muted rounded-lg">
                {(['day', 'week', 'month', 'year'] as ViewMode[]).map((mode) => (
                  <Button
                    key={mode}
                    variant={viewMode === mode ? 'default' : 'ghost'}
                    size="sm"
                    onClick={() => setViewMode(mode)}
                    className="text-xs flex-1 sm:flex-none"
                  >
                    {mode === 'day' && 'День'}
                    {mode === 'week' && 'Неделя'}
                    {mode === 'month' && 'Месяц'}
                    {mode === 'year' && 'Год'}
                  </Button>
                ))}
              </div>

              {/* Date Navigation */}
              <div className="flex items-center gap-1">
                <Button variant="outline" size="sm" onClick={() => navigateDate('prev')} className="flex-1 sm:flex-none">
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <Button variant="outline" size="sm" onClick={() => setSelectedDate(new Date())} className="flex-1 sm:flex-none text-xs sm:text-sm">
                  Сегодня
                </Button>
                <Button variant="outline" size="sm" onClick={() => navigateDate('next')} className="flex-1 sm:flex-none">
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 sm:gap-4">
          {[
            { title: 'Всего задач', value: totalTasks, icon: Tag, color: 'text-blue-500' },
            { title: 'Выполнено', value: completedTasks, icon: CheckCircle2, color: 'text-emerald-500' },
            { title: 'Услуг', value: serviceTasks.length, icon: Users, color: 'text-purple-500' },
            { title: 'Доходы', value: `${serviceRevenue.toLocaleString('ru-RU')} ₽`, icon: Wallet, color: 'text-green-500', isAmount: true },
            { title: 'План. траты', value: `${plannedExpenses.toLocaleString('ru-RU')} ₽`, icon: CreditCard, color: 'text-orange-500', isAmount: true }
          ].map((stat, index) => (
            <Card key={stat.title} className={`glass-effect border-white/20 ${index >= 3 ? 'col-span-2 sm:col-span-1' : ''}`}>
              <CardContent className="pt-3 sm:pt-6">
                <div className="flex items-center justify-between">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs sm:text-sm text-muted-foreground truncate">{stat.title}</p>
                    <p className={`text-lg sm:text-2xl font-bold ${stat.isAmount ? 'text-sm sm:text-xl' : ''} truncate`}>
                      {stat.value}
                    </p>
                  </div>
                  <stat.icon className={`w-6 h-6 sm:w-8 sm:h-8 ${stat.color} flex-shrink-0`} />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Tasks Section */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <h3 className="text-base sm:text-lg font-semibold">Задачи, услуги и траты</h3>
            
            <Dialog 
              open={isAddTaskDialogOpen || !!editingTask} 
              onOpenChange={(open) => {
                setIsAddTaskDialogOpen(open)
                if (!open) {
                  setEditingTask(null)
                  resetNewTask()
                }
              }}
            >
              <DialogTrigger asChild>
                <Button className="gap-2 bg-gradient-to-r from-violet-500 to-purple-500 w-full sm:w-auto">
                  <Plus className="w-4 h-4" />
                  <span className="sm:hidden">Добавить</span>
                  <span className="hidden sm:inline">Добавить задачу</span>
                </Button>
              </DialogTrigger>
              <DialogContent className="glass-effect border-white/20 w-[95vw] max-w-3xl max-h-[90vh] overflow-y-auto mx-auto">
                <DialogHeader>
                  <DialogTitle className="text-gradient">
                    {editingTask ? 'Редактировать задачу' : 'Новая задача'}
                  </DialogTitle>
                  <DialogDescription>
                    {editingTask ? 'Измените данные задачи' : 'Создайте новую задачу для планирования'}
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium">Приоритет</label>
                      <Select value={newTask.priority} onValueChange={(value) => 
                        setNewTask(prev => ({ ...prev, priority: value as keyof typeof PRIORITIES }))
                      }>
                        <SelectTrigger className="bg-white/50 dark:bg-white/5 border-white/20">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {Object.entries(PRIORITIES).map(([key, priority]) => (
                            <SelectItem key={key} value={key}>
                              <span className="flex items-center gap-2">
                                <span>{priority.icon}</span>
                                {priority.label}
                              </span>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-sm font-medium">Категория</label>
                      <Select value={newTask.category} onValueChange={(value) => 
                        setNewTask(prev => ({ ...prev, category: value as keyof typeof CATEGORIES }))
                      }>
                        <SelectTrigger className="bg-white/50 dark:bg-white/5 border-white/20">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {Object.entries(CATEGORIES).map(([key, category]) => (
                            <SelectItem key={key} value={key}>
                              <span className="flex items-center gap-2">
                                <span>{category.icon}</span>
                                {category.label}
                              </span>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {newTask.category === 'services' ? (
                    /* Поля для услуг */
                    <div className="space-y-4 p-3 sm:p-4 border border-pink-200 dark:border-pink-800 rounded-lg bg-pink-50/50 dark:bg-pink-900/20">
                      <h4 className="font-medium text-pink-700 dark:text-pink-300 flex items-center gap-2">
                        <Star className="w-4 h-4" />
                        Детали услуги
                      </h4>
                      
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="text-sm font-medium">Имя клиента *</label>
                          <Input
                            value={newTask.clientName}
                            onChange={(e) => setNewTask(prev => ({ ...prev, clientName: e.target.value }))}
                            placeholder="Анна Иванова"
                            className="bg-white/50 dark:bg-white/5 border-white/20"
                          />
                        </div>
                        <div>
                          <label className="text-sm font-medium">Услуга *</label>
                          <Input
                            value={newTask.serviceName}
                            onChange={(e) => setNewTask(prev => ({ ...prev, serviceName: e.target.value }))}
                            placeholder="Маникюр"
                            className="bg-white/50 dark:bg-white/5 border-white/20"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="text-sm font-medium">Описание услуги</label>
                        <Textarea
                          value={newTask.serviceDescription}
                          onChange={(e) => setNewTask(prev => ({ ...prev, serviceDescription: e.target.value }))}
                          placeholder="Дополнительные пожелания клиента..."
                          rows={3}
                          className="bg-white/50 dark:bg-white/5 border-white/20"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="text-sm font-medium">Стоимость (₽)</label>
                          <Input
                            type="number"
                            value={newTask.servicePrice}
                            onChange={(e) => setNewTask(prev => ({ ...prev, servicePrice: e.target.value }))}
                            placeholder="2000"
                            className="bg-white/50 dark:bg-white/5 border-white/20"
                          />
                        </div>
                        <div>
                          <label className="text-sm font-medium">Длительность (мин)</label>
                          <Select value={newTask.serviceDuration} onValueChange={(value) => 
                            setNewTask(prev => ({ ...prev, serviceDuration: value }))
                          }>
                            <SelectTrigger className="bg-white/50 dark:bg-white/5 border-white/20">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="30">30 минут</SelectItem>
                              <SelectItem value="45">45 минут</SelectItem>
                              <SelectItem value="60">1 час</SelectItem>
                              <SelectItem value="90">1.5 часа</SelectItem>
                              <SelectItem value="120">2 часа</SelectItem>
                              <SelectItem value="180">3 часа</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="text-sm font-medium">Телефон</label>
                          <Input
                            value={newTask.clientPhone}
                            onChange={(e) => setNewTask(prev => ({ ...prev, clientPhone: e.target.value }))}
                            placeholder="+7 (999) 123-45-67"
                            className="bg-white/50 dark:bg-white/5 border-white/20"
                          />
                        </div>
                        <div>
                          <label className="text-sm font-medium">Соцсети</label>
                          <Input
                            value={newTask.clientSocial}
                            onChange={(e) => setNewTask(prev => ({ ...prev, clientSocial: e.target.value }))}
                            placeholder="@username или ссылка"
                            className="bg-white/50 dark:bg-white/5 border-white/20"
                          />
                        </div>
                      </div>
                    </div>
                  ) : newTask.category === 'expenses' ? (
                    /* Поля для запланированных трат */
                    <div className="space-y-4 p-3 sm:p-4 border border-orange-200 dark:border-orange-800 rounded-lg bg-orange-50/50 dark:bg-orange-900/20">
                      <h4 className="font-medium text-orange-700 dark:text-orange-300 flex items-center gap-2">
                        <CreditCard className="w-4 h-4" />
                        Детали запланированной траты
                      </h4>
                      
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="text-sm font-medium">Название траты *</label>
                          <Input
                            value={newTask.expenseName}
                            onChange={(e) => setNewTask(prev => ({ ...prev, expenseName: e.target.value }))}
                            placeholder="Покупка продуктов"
                            className="bg-white/50 dark:bg-white/5 border-white/20"
                          />
                        </div>
                        <div>
                          <label className="text-sm font-medium">Сумма (₽)</label>
                          <Input
                            type="number"
                            value={newTask.expenseAmount}
                            onChange={(e) => setNewTask(prev => ({ ...prev, expenseAmount: e.target.value }))}
                            placeholder="5000"
                            className="bg-white/50 dark:bg-white/5 border-white/20"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="text-sm font-medium">Категория расходов</label>
                          <Select value={newTask.expenseCategory} onValueChange={(value) => 
                            setNewTask(prev => ({ ...prev, expenseCategory: value }))
                          }>
                            <SelectTrigger className="bg-white/50 dark:bg-white/5 border-white/20">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {Object.entries(EXPENSE_CATEGORIES).map(([key, category]) => (
                                <SelectItem key={key} value={key}>
                                  <span className="flex items-center gap-2">
                                    <span>{category.icon}</span>
                                    {category.label}
                                  </span>
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <label className="text-sm font-medium">Место/Магазин</label>
                          <Input
                            value={newTask.expenseLocation}
                            onChange={(e) => setNewTask(prev => ({ ...prev, expenseLocation: e.target.value }))}
                            placeholder="Пятерочка, Центральный рынок"
                            className="bg-white/50 dark:bg-white/5 border-white/20"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="text-sm font-medium">Описание</label>
                        <Textarea
                          value={newTask.expenseDescription}
                          onChange={(e) => setNewTask(prev => ({ ...prev, expenseDescription: e.target.value }))}
                          placeholder="Дополнительные детали о планируемой покупке..."
                          rows={3}
                          className="bg-white/50 dark:bg-white/5 border-white/20"
                        />
                      </div>
                    </div>
                  ) : (
                    /* Поля для обычных задач */
                    <>
                      <div>
                        <label className="text-sm font-medium">Название *</label>
                        <Input
                          value={newTask.title}
                          onChange={(e) => setNewTask(prev => ({ ...prev, title: e.target.value }))}
                          placeholder="Что нужно сделать?"
                          className="bg-white/50 dark:bg-white/5 border-white/20"
                        />
                      </div>
                      
                      <div>
                        <label className="text-sm font-medium">Описание</label>
                        <Textarea
                          value={newTask.description}
                          onChange={(e) => setNewTask(prev => ({ ...prev, description: e.target.value }))}
                          placeholder="Дополнительные детали..."
                          rows={3}
                          className="bg-white/50 dark:bg-white/5 border-white/20"
                        />
                      </div>
                    </>
                  )}
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium">Дата</label>
                      <Input
                        type="date"
                        value={newTask.dueDate}
                        onChange={(e) => setNewTask(prev => ({ ...prev, dueDate: e.target.value }))}
                        className="bg-white/50 dark:bg-white/5 border-white/20"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium">Время</label>
                      <Input
                        type="time"
                        value={newTask.dueTime}
                        onChange={(e) => setNewTask(prev => ({ ...prev, dueTime: e.target.value }))}
                        className="bg-white/50 dark:bg-white/5 border-white/20"
                      />
                    </div>
                  </div>
                  
                  <div className="flex flex-col sm:flex-row gap-2">
                    <Button 
                      onClick={editingTask ? updateTask : addTask} 
                      className="flex-1 bg-gradient-to-r from-emerald-500 to-blue-500"
                    >
                      {editingTask ? 'Сохранить' : 'Создать задачу'}
                    </Button>
                    <Button 
                      variant="outline" 
                      onClick={() => {
                        setIsAddTaskDialogOpen(false)
                        setEditingTask(null)
                      }}
                      className="border-white/20"
                    >
                      Отмена
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          {/* Week View for Tasks */}
          {viewMode === 'week' && (
            <div className="grid grid-cols-1 sm:grid-cols-7 gap-2 sm:gap-4">
              {getWeekDays(selectedDate).map((day, index) => {
                const dayTasks = tasks.filter(task => isSameDay(task.dueDate, day))
                const isToday = isSameDay(day, new Date())
                const minLines = isMobile ? 3 : 5
                const totalLines = Math.max(minLines, dayTasks.length)
                
                return (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className={`p-2 sm:p-4 rounded-xl glass-effect border transition-all cursor-pointer hover:shadow-lg ${
                      isToday ? 'border-orange-400 bg-gradient-to-r from-orange-400/20 to-orange-600/20' : 'border-white/10'
                    }`}
                    onClick={() => {
                      setSelectedDate(day)
                      setViewMode('day')
                    }}
                  >
                    <div className="text-center mb-2 sm:mb-4">
                      <p className={`text-xs mb-1 ${isToday ? 'text-orange-600 dark:text-orange-400 font-medium' : 'text-muted-foreground'}`}>
                        {format(day, 'EEEEE', { locale: ru })}
                      </p>
                      <p className={`text-sm sm:text-base font-semibold ${isToday ? 'text-orange-600 dark:text-orange-400' : ''}`}>
                        {format(day, 'd')}
                      </p>
                    </div>
                    
                    <div className="space-y-1 sm:space-y-2">
                      {Array.from({ length: totalLines }, (_, lineIndex) => {
                        const task = dayTasks[lineIndex]
                        
                        return (
                          <div 
                            key={lineIndex}
                            className={`h-6 sm:h-8 rounded-md border-b border-dashed border-gray-300 dark:border-gray-600 flex items-center px-1 sm:px-2 ${
                              task ? 'bg-white/20 dark:bg-white/5' : ''
                            }`}
                          >
                            {task && (
                              <div className="flex items-center gap-1 sm:gap-2 w-full">
                                <div 
                                  className={`w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full ${
                                    task.completed ? 'bg-emerald-500' : 
                                    task.category === 'services' ? 'bg-pink-400' : 
                                    task.category === 'expenses' ? 'bg-orange-400' : 'bg-blue-400'
                                  }`}
                                />
                                <span className={`text-xs truncate flex-1 ${
                                  task.completed ? 'line-through text-muted-foreground' : ''
                                }`}>
                                  {task.category === 'services' ? task.serviceName || task.title : 
                                   task.category === 'expenses' ? task.expenseName || task.title : task.title}
                                </span>
                                {task.dueTime && (
                                  <span className="text-xs text-muted-foreground hidden sm:inline">
                                    {task.dueTime}
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  </motion.div>
                )
              })}
            </div>
          )}

          {/* Calendar View for Month */}
          {viewMode === 'month' && (
            <MonthCalendar
              selectedDate={selectedDate}
              tasks={tasks}
              onDateSelect={(date) => {
                setSelectedDate(date)
                setViewMode('day')
              }}
            />
          )}

          {/* Year View */}
          {viewMode === 'year' && (
            <YearCalendar
              year={getYear(selectedDate)}
              tasks={tasks}
              selectedDate={selectedDate}
              onDateSelect={(date) => {
                setSelectedDate(date)
                setViewMode('day')
              }}
            />
          )}

          {/* Tasks List */}
          {(viewMode === 'day' || viewMode === 'month' || viewMode === 'year') && (
            <div className="grid grid-cols-1 gap-4 sm:gap-6">
              {/* Pending Tasks */}
              <Card className="glass-effect border-white/20">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                    <Circle className="w-4 h-4 sm:w-5 sm:h-5 text-orange-500" />
                    К выполнению ({filteredTasks.filter(t => !t.completed).length})
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <AnimatePresence>
                    {filteredTasks.filter(t => !t.completed).map((task, index) => (
                      <DraggableTask
                        key={task.id}
                        task={task}
                        index={index}
                        moveTask={moveTask}
                        onToggleComplete={toggleTaskComplete}
                        onEdit={handleEditTask}
                        onDelete={deleteTask}
                      />
                    ))}
                  </AnimatePresence>
                  
                  {filteredTasks.filter(t => !t.completed).length === 0 && (
                    <div className="text-center py-6 sm:py-8">
                      <CheckCircle2 className="w-8 h-8 sm:w-12 sm:h-12 mx-auto text-emerald-500 mb-4" />
                      <p className="text-sm sm:text-base text-muted-foreground">
                        Все задачи выполнены! 🎉
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Completed Tasks */}
              <Card className="glass-effect border-white/20">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                    <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-500" />
                    Выполнено ({filteredTasks.filter(t => t.completed).length})
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <AnimatePresence>
                    {filteredTasks.filter(t => t.completed).map((task, index) => (
                      <DraggableTask
                        key={task.id}
                        task={task}
                        index={index + filteredTasks.filter(t => !t.completed).length}
                        moveTask={moveTask}
                        onToggleComplete={toggleTaskComplete}
                        onEdit={handleEditTask}
                        onDelete={deleteTask}
                      />
                    ))}
                  </AnimatePresence>
                  
                  {filteredTasks.filter(t => t.completed).length === 0 && (
                    <div className="text-center py-6 sm:py-8">
                      <Clock className="w-8 h-8 sm:w-12 sm:h-12 mx-auto text-muted-foreground mb-4" />
                      <p className="text-sm sm:text-base text-muted-foreground">
                        Пока нет выполненных задач
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </div>
    </DndProvider>
  )
}