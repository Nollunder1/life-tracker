import React from 'react'
import { motion } from 'motion/react'
import { useDrag, useDrop } from 'react-dnd'
import { Button } from '../ui/button'
import { Badge } from '../ui/badge'
import { 
  Edit3, 
  Trash2, 
  CheckCircle2, 
  Circle, 
  GripVertical, 
  Clock,
  Calendar as CalendarIcon,
  Users,
  ShoppingBag,
  MapPin,
  Phone,
  Instagram
} from 'lucide-react'
import { format } from 'date-fns'
import { CATEGORIES, PRIORITIES, EXPENSE_CATEGORIES } from './constants'
import { DraggableTaskProps } from './types'

export function DraggableTask({ task, index, moveTask, onToggleComplete, onEdit, onDelete }: DraggableTaskProps) {
  const [{ isDragging }, drag] = useDrag({
    type: 'task',
    item: { index },
    collect: (monitor) => ({
      isDragging: monitor.isDragging(),
    }),
  })

  const [, drop] = useDrop({
    accept: 'task',
    hover: (draggedItem: { index: number }) => {
      if (draggedItem.index !== index) {
        moveTask(draggedItem.index, index)
        draggedItem.index = index
      }
    },
  })

  const category = CATEGORIES[task.category]
  const priority = PRIORITIES[task.priority]
  const isService = task.category === 'services'
  const isExpense = task.category === 'expenses'

  return (
    <motion.div
      ref={(node) => drag(drop(node))}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: isDragging ? 0.5 : 1, y: 0 }}
      className={`p-4 rounded-lg border bg-card cursor-move hover:shadow-md transition-shadow ${
        task.completed ? 'opacity-60' : ''
      } ${isService ? 'border-pink-200 dark:border-pink-800 bg-gradient-to-r from-pink-50/50 to-rose-50/50 dark:from-pink-900/20 dark:to-rose-900/20' : 
           isExpense ? 'border-orange-200 dark:border-orange-800 bg-gradient-to-r from-orange-50/50 to-amber-50/50 dark:from-orange-900/20 dark:to-amber-900/20' : ''}`}
    >
      <div className="flex items-start gap-3">
        <div className="flex items-center gap-2 mt-1">
          <GripVertical className="w-4 h-4 text-muted-foreground" />
          <button
            onClick={() => onToggleComplete(task.id)}
            className="hover:scale-110 transition-transform"
          >
            {task.completed ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-500" />
            ) : (
              <Circle className="w-5 h-5 text-muted-foreground hover:text-primary" />
            )}
          </button>
        </div>

        <div className="flex-1 min-w-0">
          {/* Первая строка: Название и стоимость */}
          <div className="flex items-center justify-between gap-2 mb-2">
            <h4 className={`font-medium truncate ${task.completed ? 'line-through text-muted-foreground' : ''}`}>
              {isService ? (task.serviceName || task.title) : 
               isExpense ? (task.expenseName || task.title) : task.title}
            </h4>
            {(task.servicePrice || task.expenseAmount) && (
              <Badge className={`bg-gradient-to-r text-white text-xs flex-shrink-0 ${
                isService ? 'from-pink-500 to-rose-500' : 'from-orange-500 to-amber-500'
              }`}>
                {(task.servicePrice || task.expenseAmount)?.toLocaleString('ru-RU')} ₽
              </Badge>
            )}
          </div>

          {/* Вторая строка: Теги категории и приоритета */}
          <div className="flex items-center gap-2 mb-2 flex-wrap">
            <Badge variant="secondary" className={`${category.color} text-xs`}>
              {category.icon} {category.label}
            </Badge>
            <Badge variant="outline" className={`${priority.color} text-xs`}>
              {priority.icon} {priority.label}
            </Badge>
          </div>
          
          {/* Информация о клиенте для услуг */}
          {isService && task.clientName && (
            <div className="flex items-center gap-3 mb-2 text-sm">
              <div className="flex items-center gap-1">
                <Users className="w-3 h-3 text-pink-600" />
                <span className="font-medium text-pink-700 dark:text-pink-300">{task.clientName}</span>
              </div>
              {task.serviceDuration && (
                <div className="flex items-center gap-1">
                  <Clock className="w-3 h-3 text-muted-foreground" />
                  <span className="text-muted-foreground">{task.serviceDuration} мин</span>
                </div>
              )}
            </div>
          )}

          {/* Информация о запланированной трате */}
          {isExpense && task.expenseCategory && (
            <div className="flex items-center gap-3 mb-2 text-sm">
              <div className="flex items-center gap-1">
                <ShoppingBag className="w-3 h-3 text-orange-600" />
                <span className="font-medium text-orange-700 dark:text-orange-300">
                  {EXPENSE_CATEGORIES[task.expenseCategory as keyof typeof EXPENSE_CATEGORIES]?.label}
                </span>
              </div>
              {task.expenseLocation && (
                <div className="flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-muted-foreground" />
                  <span className="text-muted-foreground">{task.expenseLocation}</span>
                </div>
              )}
            </div>
          )}
          
          {/* Описание */}
          {(task.description || task.serviceDescription || task.expenseDescription) && (
            <p className={`text-sm mb-2 ${task.completed ? 'line-through text-muted-foreground' : 'text-muted-foreground'}`}>
              {task.serviceDescription || task.expenseDescription || task.description}
            </p>
          )}
          
          {/* Контактная информация для услуг */}
          {isService && (task.clientPhone || task.clientSocial) && (
            <div className="flex items-center gap-3 mb-2 text-xs text-muted-foreground">
              {task.clientPhone && (
                <div className="flex items-center gap-1">
                  <Phone className="w-3 h-3" />
                  {task.clientPhone}
                </div>
              )}
              {task.clientSocial && (
                <div className="flex items-center gap-1">
                  <Instagram className="w-3 h-3" />
                  {task.clientSocial}
                </div>
              )}
            </div>
          )}
          
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            {task.dueTime && (
              <div className="flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {task.dueTime}
              </div>
            )}
            <div className="flex items-center gap-1">
              <CalendarIcon className="w-3 h-3" />
              {format(task.dueDate, 'dd.MM.yyyy')}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 flex-shrink-0">
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => onEdit(task)}
            className="text-muted-foreground hover:text-foreground"
          >
            <Edit3 className="w-4 h-4" />
          </Button>
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => onDelete(task.id)}
            className="text-muted-foreground hover:text-destructive"
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </motion.div>
  )
}