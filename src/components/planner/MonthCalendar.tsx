import React from 'react'
import { motion } from 'motion/react'
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card'
import { format, startOfWeek, endOfWeek, startOfMonth, endOfMonth, addDays, isSameDay, isSameMonth } from 'date-fns'
import { ru } from 'date-fns/locale'
import { CalendarProps } from './types'

export function MonthCalendar({ selectedDate, tasks, onDateSelect }: CalendarProps) {
  const monthStart = startOfMonth(selectedDate)
  const monthEnd = endOfMonth(selectedDate)
  const startDate = startOfWeek(monthStart, { weekStartsOn: 1 })
  const endDate = endOfWeek(monthEnd, { weekStartsOn: 1 })

  const days = []
  let currentDate = startDate
  
  while (currentDate <= endDate) {
    days.push(new Date(currentDate))
    currentDate = addDays(currentDate, 1)
  }

  const hasTasksOnDate = (date: Date) => {
    return tasks.some(task => isSameDay(task.dueDate, date))
  }

  const weeks = []
  for (let i = 0; i < days.length; i += 7) {
    weeks.push(days.slice(i, i + 7))
  }

  return (
    <Card className="glass-effect border-white/20">
      <CardHeader>
        <CardTitle className="text-center text-2xl">
          {format(selectedDate, 'LLLL yyyy', { locale: ru })}
        </CardTitle>
      </CardHeader>
      <CardContent className="p-6">
        <div className="max-w-5xl mx-auto">
          {/* Заголовки дней недели */}
          <div className="grid grid-cols-7 gap-3 mb-4">
            {['Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота', 'Воскресенье'].map(day => (
              <div key={day} className="text-center text-sm font-medium text-muted-foreground p-2">
                {day}
              </div>
            ))}
          </div>
          
          {/* Календарная сетка */}
          <div className="space-y-3">
            {weeks.map((week, weekIndex) => (
              <div key={weekIndex} className="grid grid-cols-7 gap-3">
                {week.map((day, dayIndex) => {
                  const isCurrentMonth = isSameMonth(day, selectedDate)
                  const isToday = isSameDay(day, new Date())
                  const isSelected = isSameDay(day, selectedDate)
                  const hasTasks = hasTasksOnDate(day)
                  
                  return (
                    <motion.button
                      key={dayIndex}
                      onClick={() => onDateSelect(day)}
                      className={`
                        h-16 w-full rounded-xl transition-all hover:shadow-md border-2 flex items-center justify-center font-medium
                        ${!isCurrentMonth ? 'text-muted-foreground/50 border-transparent' : 'border-white/10'}
                        ${isToday ? 'bg-gradient-to-r from-orange-400 to-orange-600 text-white font-semibold border-orange-400 shadow-lg' : ''}
                        ${isSelected && !isToday ? 'bg-primary text-primary-foreground border-primary' : ''}
                        ${hasTasks && !isToday && !isSelected ? 'bg-gradient-to-r from-violet-400/30 to-purple-500/30 text-violet-700 dark:text-violet-300 font-semibold border-violet-400' : ''}
                        ${!hasTasks && !isToday && !isSelected && isCurrentMonth ? 'hover:bg-muted hover:border-white/20' : ''}
                      `}
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.2, delay: (weekIndex * 7 + dayIndex) * 0.01 }}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      {format(day, 'd')}
                    </motion.button>
                  )
                })}
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}