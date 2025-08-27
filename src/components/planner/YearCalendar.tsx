import React from 'react'
import { motion } from 'motion/react'
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card'
import { format, isSameDay, getDaysInMonth, getMonth } from 'date-fns'
import { ru } from 'date-fns/locale'
import { YearCalendarProps } from './types'

export function YearCalendar({ year, tasks, selectedDate, onDateSelect }: YearCalendarProps) {
  const months = Array.from({ length: 12 }, (_, i) => {
    const date = new Date(year, i, 1)
    return date
  })

  const hasTasksOnDate = (date: Date) => {
    return tasks.some(task => isSameDay(task.dueDate, date))
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      {months.map((monthDate, index) => {
        const firstDayOfMonth = new Date(year, index, 1)
        const startDate = new Date(firstDayOfMonth)
        startDate.setDate(startDate.getDate() - firstDayOfMonth.getDay() + 1) // Начало с понедельника
        
        const days = Array.from({ length: 42 }, (_, i) => {
          const date = new Date(startDate)
          date.setDate(startDate.getDate() + i)
          return date
        })

        return (
          <motion.div
            key={index}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3, delay: index * 0.05 }}
          >
            <Card className="glass-effect border-white/20">
              <CardHeader className="pb-3">
                <CardTitle className="text-center text-lg">
                  {format(monthDate, 'LLLL', { locale: ru })}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-3">
                <div className="grid grid-cols-7 gap-1 mb-2">
                  {['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map(day => (
                    <div key={day} className="text-center text-xs font-medium text-muted-foreground p-1">
                      {day}
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-1">
                  {days.map((day, dayIndex) => {
                    const isCurrentMonth = getMonth(day) === index
                    const isToday = isSameDay(day, new Date())
                    const isSelected = isSameDay(day, selectedDate)
                    const hasTasks = hasTasksOnDate(day)
                    
                    return (
                      <button
                        key={dayIndex}
                        onClick={() => onDateSelect(day)}
                        className={`
                          w-8 h-8 text-xs rounded-md transition-all hover:bg-muted
                          ${!isCurrentMonth ? 'text-muted-foreground/50' : ''}
                          ${isToday ? 'bg-gradient-to-r from-orange-400 to-orange-600 text-white font-semibold' : ''}
                          ${isSelected && !isToday ? 'bg-primary text-primary-foreground' : ''}
                          ${hasTasks && !isToday && !isSelected ? 'bg-gradient-to-r from-violet-400/30 to-purple-500/30 text-violet-700 dark:text-violet-300 font-medium' : ''}
                        `}
                      >
                        {format(day, 'd')}
                      </button>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )
      })}
    </div>
  )
}