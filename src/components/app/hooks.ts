import { useState, useEffect } from 'react'
import { isSameDay } from 'date-fns'
import { Habit, Task } from './types'

export function useIsMobile() {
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

export function useTodayStats() {
  const [todayIncompleteHabits, setTodayIncompleteHabits] = useState<number>(0)
  const [todayIncompleteTasks, setTodayIncompleteTasks] = useState<number>(0)

  const updateStats = () => {
    // Подсчет невыполненных привычек на сегодня
    const savedHabits = localStorage.getItem('habits')
    if (savedHabits) {
      const habits: Habit[] = JSON.parse(savedHabits).map((h: any) => ({
        ...h,
        completedDates: h.completedDates.map((d: string) => new Date(d))
      }))
      
      const today = new Date()
      const incompleteHabits = habits.filter(habit => 
        !habit.completedDates.some(date => isSameDay(date, today))
      ).length
      
      setTodayIncompleteHabits(incompleteHabits)
    }

    // Подсчет невыполненных задач на сегодня
    const savedTasks = localStorage.getItem('tasks')
    if (savedTasks) {
      const tasks: Task[] = JSON.parse(savedTasks).map((t: any) => ({
        ...t,
        dueDate: new Date(t.dueDate)
      }))
      
      const today = new Date()
      const incompleteTasks = tasks.filter(task => 
        isSameDay(task.dueDate, today) && !task.completed
      ).length
      
      setTodayIncompleteTasks(incompleteTasks)
    }
  }

  return {
    todayIncompleteHabits,
    todayIncompleteTasks,
    updateStats
  }
}