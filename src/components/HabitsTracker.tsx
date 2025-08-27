import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Badge } from './ui/badge'
import { Progress } from './ui/progress'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog'
import { Calendar } from './ui/calendar'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select'
import { Plus, Target, Flame, Calendar as CalendarIcon, Trash2, Edit3, Award, CheckCircle2, X, Sparkles, TrendingUp } from 'lucide-react'
import { format, startOfWeek, addDays, isSameDay, subDays, isAfter } from 'date-fns'
import { ru } from 'date-fns/locale'

interface Habit {
  id: string
  name: string
  description: string
  category: 'health' | 'productivity' | 'learning' | 'mindfulness' | 'other'
  targetDays: number[]
  completedDates: Date[]
  createdAt: Date
  streak: number
  color: string
}

const HABIT_COLORS = [
  'bg-gradient-to-r from-emerald-400 to-emerald-600',
  'bg-gradient-to-r from-blue-400 to-blue-600',
  'bg-gradient-to-r from-purple-400 to-purple-600',
  'bg-gradient-to-r from-pink-400 to-pink-600',
  'bg-gradient-to-r from-orange-400 to-orange-600',
  'bg-gradient-to-r from-cyan-400 to-cyan-600'
]

const CATEGORIES = {
  health: { label: 'Здоровье', icon: '💪', color: 'text-emerald-600', bgColor: 'bg-emerald-500/10' },
  productivity: { label: 'Продуктивность', icon: '⚡', color: 'text-blue-600', bgColor: 'bg-blue-500/10' },
  learning: { label: 'Обучение', icon: '📚', color: 'text-purple-600', bgColor: 'bg-purple-500/10' },
  mindfulness: { label: 'Осознанность', icon: '🧘', color: 'text-pink-600', bgColor: 'bg-pink-500/10' },
  other: { label: 'Другое', icon: '🎯', color: 'text-gray-600', bgColor: 'bg-gray-500/10' }
}

export function HabitsTracker() {
  const [habits, setHabits] = useState<Habit[]>([])
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [selectedDate, setSelectedDate] = useState<Date>(new Date())
  const [newHabit, setNewHabit] = useState({
    name: '',
    description: '',
    category: 'health' as keyof typeof CATEGORIES,
    targetDays: [1, 2, 3, 4, 5, 6, 0] // По умолчанию каждый день
  })

  // Загрузка данных из localStorage
  useEffect(() => {
    const saved = localStorage.getItem('habits')
    if (saved) {
      const parsed = JSON.parse(saved)
      setHabits(parsed.map((h: any) => ({
        ...h,
        completedDates: h.completedDates.map((d: string) => new Date(d)),
        createdAt: new Date(h.createdAt)
      })))
    }
  }, [])

  // Сохранение в localStorage
  useEffect(() => {
    localStorage.setItem('habits', JSON.stringify(habits))
  }, [habits])

  const addHabit = () => {
    if (!newHabit.name.trim()) return

    const habit: Habit = {
      id: Date.now().toString(),
      ...newHabit,
      completedDates: [],
      createdAt: new Date(),
      streak: 0,
      color: HABIT_COLORS[Math.floor(Math.random() * HABIT_COLORS.length)]
    }

    setHabits(prev => [...prev, habit])
    setNewHabit({
      name: '',
      description: '',
      category: 'health',
      targetDays: [1, 2, 3, 4, 5, 6, 0]
    })
    setIsAddDialogOpen(false)
  }

  const toggleHabitCompletion = (habitId: string, date: Date) => {
    // Проверяем, что дата не в будущем
    const today = new Date()
    today.setHours(23, 59, 59, 999) // Устанавливаем конец дня для корректного сравнения
    
    if (isAfter(date, today)) {
      return // Не позволяем отмечать привычки на будущие даты
    }

    setHabits(prev => prev.map(habit => {
      if (habit.id !== habitId) return habit

      const isCompleted = habit.completedDates.some(d => isSameDay(d, date))
      let newCompletedDates: Date[]
      
      if (isCompleted) {
        newCompletedDates = habit.completedDates.filter(d => !isSameDay(d, date))
      } else {
        newCompletedDates = [...habit.completedDates, date]
      }

      // Пересчитываем streak
      let streak = 0
      const currentDay = new Date()
      for (let i = 0; i < 365; i++) {
        const checkDate = subDays(currentDay, i)
        const isDateCompleted = newCompletedDates.some(d => isSameDay(d, checkDate))
        if (isDateCompleted) {
          streak++
        } else {
          break
        }
      }

      return {
        ...habit,
        completedDates: newCompletedDates,
        streak
      }
    }))
  }

  const deleteHabit = (habitId: string) => {
    setHabits(prev => prev.filter(h => h.id !== habitId))
  }

  const getWeekDays = () => {
    const start = startOfWeek(selectedDate, { weekStartsOn: 1 })
    return Array.from({ length: 7 }, (_, i) => addDays(start, i))
  }

  const getHabitCompletionForDate = (habit: Habit, date: Date) => {
    return habit.completedDates.some(d => isSameDay(d, date))
  }

  const getHabitProgressThisWeek = (habit: Habit) => {
    const weekDays = getWeekDays()
    const completedThisWeek = weekDays.filter(day => 
      getHabitCompletionForDate(habit, day)
    ).length
    return (completedThisWeek / 7) * 100
  }

  const isDateInFuture = (date: Date) => {
    const today = new Date()
    today.setHours(23, 59, 59, 999)
    return isAfter(date, today)
  }

  return (
    <div className="p-3 sm:p-6 max-w-7xl mx-auto space-y-6 sm:space-y-8">
      {/* Header */}
      <motion.div 
        className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="flex-1">
          <h2 className="text-2xl sm:text-3xl font-bold text-gradient mb-2">Мои привычки</h2>
          <p className="text-sm sm:text-base text-muted-foreground">
            Отслеживайте свой прогресс и формируйте полезные привычки
          </p>
        </div>
        
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <motion.div
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <Button className="gap-2 bg-gradient-to-r from-violet-500 to-purple-500 hover:from-violet-600 hover:to-purple-600 shadow-lg shadow-purple-500/25">
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline">Добавить привычку</span>
                <span className="sm:hidden">Добавить</span>
              </Button>
            </motion.div>
          </DialogTrigger>
          <DialogContent className="glass-effect border-white/20 w-[95vw] max-w-md mx-auto">
            <DialogHeader>
              <DialogTitle className="text-gradient">Новая привычка</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium">Название</label>
                <Input
                  value={newHabit.name}
                  onChange={(e) => setNewHabit(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Например: Утренняя зарядка"
                  className="mt-1 bg-white/50 dark:bg-white/5 border-white/20"
                />
              </div>
              <div>
                <label className="text-sm font-medium">Описание</label>
                <Input
                  value={newHabit.description}
                  onChange={(e) => setNewHabit(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Описание привычки"
                  className="mt-1 bg-white/50 dark:bg-white/5 border-white/20"
                />
              </div>
              <div>
                <label className="text-sm font-medium">Категория</label>
                <Select value={newHabit.category} onValueChange={(value) => 
                  setNewHabit(prev => ({ ...prev, category: value as keyof typeof CATEGORIES }))
                }>
                  <SelectTrigger className="mt-1 bg-white/50 dark:bg-white/5 border-white/20">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(CATEGORIES).map(([key, cat]) => (
                      <SelectItem key={key} value={key}>
                        <span className="flex items-center gap-2">
                          <span>{cat.icon}</span>
                          {cat.label}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <Button onClick={addHabit} className="flex-1 bg-gradient-to-r from-emerald-500 to-blue-500">
                  Создать привычку
                </Button>
                <Button variant="outline" onClick={() => setIsAddDialogOpen(false)} className="border-white/20">
                  Отмена
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </motion.div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
        {[
          {
            title: 'Всего привычек',
            value: habits.length,
            icon: Target,
            color: 'text-blue-500',
            bgColor: 'from-blue-500/10 to-blue-600/5',
            borderColor: 'border-blue-500/20'
          },
          {
            title: 'Лучший streak',
            value: Math.max(...habits.map(h => h.streak), 0),
            icon: Flame,
            color: 'text-orange-500',
            bgColor: 'from-orange-500/10 to-orange-600/5',
            borderColor: 'border-orange-500/20'
          },
          {
            title: 'Выполнено сегодня',
            value: habits.filter(h => getHabitCompletionForDate(h, new Date())).length,
            icon: CheckCircle2,
            color: 'text-emerald-500',
            bgColor: 'from-emerald-500/10 to-emerald-600/5',
            borderColor: 'border-emerald-500/20'
          }
        ].map((stat, index) => (
          <motion.div
            key={stat.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: index * 0.1 }}
          >
            <Card className={`glass-effect border ${stat.borderColor} hover:shadow-lg transition-all duration-300`}>
              <CardContent className="pt-4 sm:pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs sm:text-sm text-muted-foreground mb-1">{stat.title}</p>
                    <motion.p 
                      className="text-xl sm:text-3xl font-bold"
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ duration: 0.5, delay: index * 0.1 + 0.3 }}
                    >
                      {stat.value}
                    </motion.p>
                  </div>
                  <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-gradient-to-r ${stat.bgColor} flex items-center justify-center`}>
                    <stat.icon className={`w-5 h-5 sm:w-6 sm:h-6 ${stat.color}`} />
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Week Calendar */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.4 }}
      >
        <Card className="glass-effect border-white/20 shadow-xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-3 text-lg sm:text-xl">
              <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-lg bg-gradient-to-r from-indigo-500 to-purple-500 flex items-center justify-center">
                <CalendarIcon className="w-3 h-3 sm:w-4 sm:h-4 text-white" />
              </div>
              <span className="text-gradient">
                Неделя: {format(selectedDate, 'dd.MM.yyyy', { locale: ru })}
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-7 gap-1 sm:gap-3 mb-4 sm:mb-6">
              {getWeekDays().map((day, index) => {
                const isToday = isSameDay(day, new Date())
                const isFuture = isDateInFuture(day)
                
                return (
                  <motion.div 
                    key={index} 
                    className={`text-center p-2 sm:p-3 rounded-xl glass-effect border transition-all duration-300 ${
                      isToday 
                        ? 'border-orange-400 bg-gradient-to-r from-orange-400/20 to-orange-600/20 shadow-lg shadow-orange-500/25' 
                        : isFuture
                        ? 'border-gray-300 dark:border-gray-600 opacity-50'
                        : 'border-white/10'
                    }`}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.3, delay: index * 0.05 }}
                  >
                    <p className={`text-xs mb-1 ${
                      isToday ? 'text-orange-600 dark:text-orange-400 font-medium' : 
                      isFuture ? 'text-gray-400' : 'text-muted-foreground'
                    }`}>
                      {format(day, 'EEEEE', { locale: ru })}
                    </p>
                    <p className={`text-sm sm:text-base font-semibold ${
                      isToday ? 'text-orange-600 dark:text-orange-400' : 
                      isFuture ? 'text-gray-400' : ''
                    }`}>
                      {format(day, 'd')}
                    </p>
                    {isFuture && (
                      <p className="text-xs text-gray-400 mt-1">Будущее</p>
                    )}
                  </motion.div>
                )
              })}
            </div>

            <div className="space-y-3 sm:space-y-4">
              <AnimatePresence>
                {habits.map((habit, habitIndex) => (
                  <motion.div
                    key={habit.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.3, delay: habitIndex * 0.05 }}
                    className="group p-3 sm:p-4 rounded-xl glass-effect border border-white/10 hover:border-white/20 transition-all duration-300"
                  >
                    <div className="flex flex-col gap-3">
                      <div className="flex items-center gap-3">
                        <div className={`w-4 h-4 sm:w-6 sm:h-6 rounded-full ${habit.color} shadow-lg flex-shrink-0`} />
                        
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-2">
                            <h4 className="font-semibold text-sm sm:text-base truncate">{habit.name}</h4>
                            <div className="flex items-center gap-2 flex-wrap">
                              <div className={`px-2 py-1 rounded-lg ${CATEGORIES[habit.category].bgColor} border border-white/10`}>
                                <span className="text-xs flex items-center gap-1">
                                  <span>{CATEGORIES[habit.category].icon}</span>
                                  <span className="hidden sm:inline">{CATEGORIES[habit.category].label}</span>
                                </span>
                              </div>
                              {habit.streak > 0 && (
                                <motion.div
                                  initial={{ scale: 0 }}
                                  animate={{ scale: 1 }}
                                  className="px-2 py-1 rounded-lg bg-gradient-to-r from-orange-500/20 to-red-500/20 border border-orange-500/20"
                                >
                                  <span className="text-xs flex items-center gap-1 text-orange-600 dark:text-orange-400">
                                    <Flame className="w-3 h-3" />
                                    {habit.streak}
                                  </span>
                                </motion.div>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="flex-1 bg-white/20 dark:bg-white/10 rounded-full h-2">
                              <motion.div 
                                className="bg-gradient-to-r from-emerald-400 to-blue-500 h-2 rounded-full"
                                initial={{ width: 0 }}
                                animate={{ width: `${getHabitProgressThisWeek(habit)}%` }}
                                transition={{ duration: 1, delay: habitIndex * 0.1 }}
                              />
                            </div>
                            <span className="text-xs text-muted-foreground font-medium">
                              {Math.round(getHabitProgressThisWeek(habit))}%
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="text-muted-foreground hover:text-foreground hover:bg-white/10 w-8 h-8 p-0"
                          >
                            <Edit3 className="w-3 h-3 sm:w-4 sm:h-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="text-muted-foreground hover:text-destructive hover:bg-red-500/10 w-8 h-8 p-0"
                            onClick={() => deleteHabit(habit.id)}
                          >
                            <Trash2 className="w-3 h-3 sm:w-4 sm:h-4" />
                          </Button>
                        </div>
                      </div>

                      <div className="flex items-center justify-center gap-1 sm:gap-2 overflow-x-auto">
                        {getWeekDays().map((day, dayIndex) => {
                          const isCompleted = getHabitCompletionForDate(habit, day)
                          const isToday = isSameDay(day, new Date())
                          const isFuture = isDateInFuture(day)
                          
                          return (
                            <motion.button
                              key={dayIndex}
                              whileHover={!isFuture ? { scale: 1.15 } : {}}
                              whileTap={!isFuture ? { scale: 0.9 } : {}}
                              onClick={() => !isFuture && toggleHabitCompletion(habit.id, day)}
                              disabled={isFuture}
                              className={`w-8 h-8 sm:w-10 sm:h-10 rounded-full border-2 flex items-center justify-center transition-all duration-300 flex-shrink-0 ${
                                isCompleted
                                  ? 'bg-gradient-to-r from-orange-400 to-orange-600 border-transparent text-white shadow-lg'
                                  : isFuture
                                  ? 'border-gray-300 dark:border-gray-600 bg-gray-100 dark:bg-gray-700 opacity-50 cursor-not-allowed'
                                  : isToday
                                  ? 'border-gray-400 bg-gray-100 dark:bg-gray-800 hover:border-black dark:hover:border-white cursor-pointer'
                                  : 'border-gray-400 hover:border-black dark:hover:border-white cursor-pointer'
                              }`}
                            >
                              {isCompleted ? (
                                <motion.div
                                  initial={{ scale: 0 }}
                                  animate={{ scale: 1 }}
                                  transition={{ duration: 0.2 }}
                                >
                                  <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5" />
                                </motion.div>
                              ) : (
                                <span className={`text-xs sm:text-sm font-medium ${
                                  isFuture ? 'text-gray-400' : 'text-gray-600 dark:text-gray-400'
                                }`}>
                                  {format(day, 'd')}
                                </span>
                              )}
                            </motion.button>
                          )
                        })}
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>

            {habits.length === 0 && (
              <motion.div 
                className="text-center py-12 sm:py-16"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.5 }}
              >
                <div className="w-16 h-16 sm:w-20 sm:h-20 mx-auto mb-4 rounded-full bg-gradient-to-r from-purple-500/20 to-pink-500/20 flex items-center justify-center">
                  <Target className="w-8 h-8 sm:w-10 sm:h-10 text-purple-500" />
                </div>
                <p className="text-muted-foreground text-base sm:text-lg">
                  Пока нет привычек. Добавьте первую привычку для отслеживания!
                </p>
              </motion.div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Achievement popup animation */}
      <AnimatePresence>
        {habits.some(h => h.streak >= 7) && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8, y: 50 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 50 }}
            className="fixed bottom-6 right-4 sm:right-6 p-4 bg-gradient-to-r from-emerald-500 to-green-500 text-white rounded-xl shadow-xl border border-white/20 max-w-xs sm:max-w-sm"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center">
                <Award className="w-5 h-5" />
              </div>
              <div>
                <p className="font-semibold text-sm sm:text-base">Поздравляем! 🎉</p>
                <p className="text-xs sm:text-sm opacity-90">7 дней подряд! Отличная работа!</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}