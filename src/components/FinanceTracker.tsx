import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Badge } from './ui/badge'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select'
import { Progress } from './ui/progress'
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs'
import { 
  Plus, 
  Wallet, 
  TrendingUp, 
  TrendingDown, 
  Target, 
  Calendar,
  ShoppingCart,
  Home,
  Car,
  Coffee,
  Briefcase,
  Heart,
  Gamepad2,
  Trash2
} from 'lucide-react'
import { format, startOfMonth, endOfMonth, subMonths, addMonths } from 'date-fns'
import { ru } from 'date-fns/locale'
import { LineChart, Line, AreaChart, Area, PieChart as RechartsPieChart, Pie, Cell, ResponsiveContainer, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts'

interface Transaction {
  id: string
  amount: number
  category: string
  description: string
  type: 'income' | 'expense'
  date: Date
  createdAt: Date
  isGoalTransaction?: boolean
  goalId?: string
}

interface SavingsGoal {
  id: string
  name: string
  targetAmount: number
  currentAmount: number
  deadline: Date
  description: string
  createdAt: Date
}

const EXPENSE_CATEGORIES = {
  food: { label: 'Питание', icon: Coffee, color: '#FF6B35' },
  transport: { label: 'Транспорт', icon: Car, color: '#4DABF7' },
  housing: { label: 'Жилье', icon: Home, color: '#69DB7C' },
  shopping: { label: 'Покупки', icon: ShoppingCart, color: '#FF8CC8' },
  healthcare: { label: 'Здоровье', icon: Heart, color: '#FF6B6B' },
  entertainment: { label: 'Развлечения', icon: Gamepad2, color: '#DA77F2' },
  goals: { label: 'Цели накоплений', icon: Target, color: '#8B5CF6' },
  other: { label: 'Другое', icon: Wallet, color: '#868E96' }
}

const INCOME_CATEGORIES = {
  salary: { label: 'Зарплата', icon: Briefcase, color: '#51CF66' },
  freelance: { label: 'Фриланс', icon: Wallet, color: '#FF8CC8' },
  investment: { label: 'Инвестиции', icon: TrendingUp, color: '#4DABF7' },
  goals: { label: 'Средства из целей', icon: Target, color: '#8B5CF6' },
  other: { label: 'Другое', icon: Wallet, color: '#868E96' }
}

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

export function FinanceTracker() {
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [savingsGoals, setSavingsGoals] = useState<SavingsGoal[]>([])
  const [selectedMonth, setSelectedMonth] = useState<Date>(new Date())
  const [isAddTransactionOpen, setIsAddTransactionOpen] = useState(false)
  const [isAddGoalOpen, setIsAddGoalOpen] = useState(false)
  const isMobile = useIsMobile()
  
  const [newTransaction, setNewTransaction] = useState({
    amount: '',
    category: '',
    description: '',
    type: 'expense' as 'income' | 'expense'
  })
  const [newGoal, setNewGoal] = useState({
    name: '',
    targetAmount: '',
    description: '',
    deadline: ''
  })

  // Загрузка данных из localStorage
  useEffect(() => {
    const savedTransactions = localStorage.getItem('transactions')
    const savedGoals = localStorage.getItem('savingsGoals')
    
    if (savedTransactions) {
      const parsed = JSON.parse(savedTransactions)
      setTransactions(parsed.map((t: any) => ({
        ...t,
        date: new Date(t.date),
        createdAt: new Date(t.createdAt)
      })))
    }
    
    if (savedGoals) {
      const parsed = JSON.parse(savedGoals)
      setSavingsGoals(parsed.map((g: any) => ({
        ...g,
        deadline: new Date(g.deadline),
        createdAt: new Date(g.createdAt)
      })))
    }
  }, [])

  // Сохранение в localStorage
  useEffect(() => {
    localStorage.setItem('transactions', JSON.stringify(transactions))
  }, [transactions])

  useEffect(() => {
    localStorage.setItem('savingsGoals', JSON.stringify(savingsGoals))
  }, [savingsGoals])

  const addTransaction = () => {
    if (!newTransaction.amount || !newTransaction.category) return

    const transaction: Transaction = {
      id: Date.now().toString(),
      amount: parseFloat(newTransaction.amount),
      category: newTransaction.category,
      description: newTransaction.description,
      type: newTransaction.type,
      date: new Date(),
      createdAt: new Date()
    }

    setTransactions(prev => [...prev, transaction])
    setNewTransaction({
      amount: '',
      category: '',
      description: '',
      type: 'expense'
    })
    setIsAddTransactionOpen(false)
  }

  const addSavingsGoal = () => {
    if (!newGoal.name || !newGoal.targetAmount || !newGoal.deadline) return

    const goal: SavingsGoal = {
      id: Date.now().toString(),
      name: newGoal.name,
      targetAmount: parseFloat(newGoal.targetAmount),
      currentAmount: 0,
      deadline: new Date(newGoal.deadline),
      description: newGoal.description,
      createdAt: new Date()
    }

    setSavingsGoals(prev => [...prev, goal])
    setNewGoal({
      name: '',
      targetAmount: '',
      description: '',
      deadline: ''
    })
    setIsAddGoalOpen(false)
  }

  const deleteTransaction = (id: string) => {
    setTransactions(prev => prev.filter(t => t.id !== id))
  }

  const updateGoalAmount = (goalId: string, amount: number) => {
    const goal = savingsGoals.find(g => g.id === goalId)
    if (!goal) return

    setSavingsGoals(prev => prev.map(g =>
      g.id === goalId
        ? { ...g, currentAmount: Math.max(0, g.currentAmount + amount) }
        : g
    ))

    const transaction: Transaction = {
      id: `goal-${Date.now()}`,
      amount: Math.abs(amount),
      category: 'goals',
      description: amount > 0 
        ? `Пополнение цели: ${goal.name}`
        : `Снятие средств с цели: ${goal.name}`,
      type: amount > 0 ? 'expense' : 'income',
      date: new Date(),
      createdAt: new Date(),
      isGoalTransaction: true,
      goalId: goalId
    }

    setTransactions(prev => [...prev, transaction])
  }

  // Вычисления для текущего месяца
  const monthStart = startOfMonth(selectedMonth)
  const monthEnd = endOfMonth(selectedMonth)
  const monthTransactions = transactions.filter(t => 
    t.date >= monthStart && t.date <= monthEnd
  )

  const monthIncome = monthTransactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0)

  const monthExpenses = monthTransactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0)

  const monthBalance = monthIncome - monthExpenses

  const monthGoalExpenses = monthTransactions
    .filter(t => t.type === 'expense' && t.isGoalTransaction)
    .reduce((sum, t) => sum + t.amount, 0)

  const monthGoalIncome = monthTransactions
    .filter(t => t.type === 'income' && t.isGoalTransaction)
    .reduce((sum, t) => sum + t.amount, 0)

  const totalInGoals = savingsGoals.reduce((sum, goal) => sum + goal.currentAmount, 0)

  const expensesByCategory = monthTransactions
    .filter(t => t.type === 'expense')
    .reduce((acc, t) => {
      acc[t.category] = (acc[t.category] || 0) + t.amount
      return acc
    }, {} as Record<string, number>)

  const pieChartData = Object.entries(expensesByCategory).map(([category, amount]) => ({
    name: EXPENSE_CATEGORIES[category as keyof typeof EXPENSE_CATEGORIES]?.label || category,
    value: amount,
    color: EXPENSE_CATEGORIES[category as keyof typeof EXPENSE_CATEGORIES]?.color || '#868E96'
  }))

  const monthlyData = Array.from({ length: 6 }, (_, i) => {
    const month = subMonths(new Date(), 5 - i)
    const monthTrans = transactions.filter(t => 
      t.date >= startOfMonth(month) && t.date <= endOfMonth(month)
    )
    
    const income = monthTrans.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0)
    const expenses = monthTrans.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0)
    
    return {
      month: format(month, 'MMM', { locale: ru }),
      income,
      expenses,
      balance: income - expenses
    }
  })

  return (
    <div className="p-3 sm:p-6 max-w-7xl mx-auto space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex-1">
          <h2 className="text-xl sm:text-2xl font-bold">Финансы</h2>
          <p className="text-sm sm:text-base text-muted-foreground">
            {format(selectedMonth, 'MMMM yyyy', { locale: ru })}
          </p>
        </div>
        
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setSelectedMonth(subMonths(selectedMonth, 1))}
            className="flex-1 sm:flex-none"
          >
            ←
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setSelectedMonth(new Date())}
            className="flex-1 sm:flex-none text-xs sm:text-sm"
          >
            Текущий месяц
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setSelectedMonth(addMonths(selectedMonth, 1))}
            className="flex-1 sm:flex-none"
          >
            →
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <Card>
          <CardContent className="pt-4 sm:pt-6">
            <div className="flex items-center justify-between">
              <div className="min-w-0 flex-1">
                <p className="text-xs sm:text-sm text-muted-foreground">Доходы</p>
                <p className="text-lg sm:text-2xl font-bold text-emerald-600 truncate">
                  {monthIncome.toLocaleString('ru-RU')} ₽
                </p>
                {monthGoalIncome > 0 && (
                  <p className="text-xs text-purple-600 dark:text-purple-400 truncate">
                    из них {monthGoalIncome.toLocaleString('ru-RU')} ₽ взято из целей
                  </p>
                )}
              </div>
              <TrendingUp className="w-6 h-6 sm:w-8 sm:h-8 text-emerald-500 flex-shrink-0" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="pt-4 sm:pt-6">
            <div className="flex items-center justify-between">
              <div className="min-w-0 flex-1">
                <p className="text-xs sm:text-sm text-muted-foreground">Расходы</p>
                <p className="text-lg sm:text-2xl font-bold text-red-600 truncate">
                  {monthExpenses.toLocaleString('ru-RU')} ₽
                </p>
                {monthGoalExpenses > 0 && (
                  <p className="text-xs text-purple-600 dark:text-purple-400 truncate">
                    из них {monthGoalExpenses.toLocaleString('ru-RU')} ₽ на цели
                  </p>
                )}
              </div>
              <TrendingDown className="w-6 h-6 sm:w-8 sm:h-8 text-red-500 flex-shrink-0" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4 sm:pt-6">
            <div className="flex items-center justify-between">
              <div className="min-w-0 flex-1">
                <p className="text-xs sm:text-sm text-muted-foreground">Баланс</p>
                <p className={`text-lg sm:text-2xl font-bold truncate ${monthBalance >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                  {monthBalance.toLocaleString('ru-RU')} ₽
                </p>
                {totalInGoals > 0 && (
                  <p className="text-xs text-purple-600 dark:text-purple-400 truncate">
                    {totalInGoals.toLocaleString('ru-RU')} ₽ заложено в цели
                  </p>
                )}
              </div>
              <Wallet className="w-6 h-6 sm:w-8 sm:h-8 text-blue-500 flex-shrink-0" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4 sm:pt-6">
            <div className="flex items-center justify-between">
              <div className="min-w-0 flex-1">
                <p className="text-xs sm:text-sm text-muted-foreground">Транзакций</p>
                <p className="text-lg sm:text-2xl font-bold">{monthTransactions.length}</p>
              </div>
              <Calendar className="w-6 h-6 sm:w-8 sm:h-8 text-purple-500 flex-shrink-0" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="analytics" className="space-y-4 sm:space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="analytics" className="text-xs sm:text-sm">Аналитика</TabsTrigger>
          <TabsTrigger value="transactions" className="text-xs sm:text-sm">Транзакции</TabsTrigger>
          <TabsTrigger value="goals" className="text-xs sm:text-sm">Цели</TabsTrigger>
        </TabsList>

        {/* Analytics Tab */}
        <TabsContent value="analytics" className="space-y-4 sm:space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:gap-6">
            {/* Trend Chart */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base sm:text-lg">Тренды по месяцам</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={isMobile ? 250 : 300}>
                  <LineChart data={monthlyData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <Tooltip 
                      formatter={(value: number) => [`${value.toLocaleString('ru-RU')} ₽`, '']}
                    />
                    <Legend />
                    <Line 
                      type="monotone" 
                      dataKey="income" 
                      stroke="#10B981" 
                      strokeWidth={2}
                      name="Доходы"
                    />
                    <Line 
                      type="monotone" 
                      dataKey="expenses" 
                      stroke="#EF4444" 
                      strokeWidth={2}
                      name="Расходы"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Category Breakdown */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base sm:text-lg">Расходы по категориям</CardTitle>
              </CardHeader>
              <CardContent>
                {pieChartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={isMobile ? 250 : 300}>
                    <RechartsPieChart>
                      <Pie
                        data={pieChartData}
                        cx="50%"
                        cy="50%"
                        outerRadius={isMobile ? 60 : 80}
                        dataKey="value"
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      >
                        {pieChartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip 
                        formatter={(value: number) => [`${value.toLocaleString('ru-RU')} ₽`, 'Сумма']}
                      />
                    </RechartsPieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-[250px] sm:h-[300px] flex items-center justify-center text-muted-foreground">
                    Нет данных для отображения
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Detailed Analytics */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base sm:text-lg">Детальная аналитика</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={isMobile ? 300 : 400}>
                  <AreaChart data={monthlyData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <Tooltip 
                      formatter={(value: number) => [`${value.toLocaleString('ru-RU')} ₽`, '']}
                    />
                    <Legend />
                    <Area
                      type="monotone"
                      dataKey="income"
                      stackId="1"
                      stroke="#10B981"
                      fill="#10B981"
                      fillOpacity={0.6}
                      name="Доходы"
                    />
                    <Area
                      type="monotone"
                      dataKey="expenses"
                      stackId="2"
                      stroke="#EF4444"
                      fill="#EF4444"
                      fillOpacity={0.6}
                      name="Расходы"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Recent Transactions */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base sm:text-lg">Последние транзакции</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 sm:space-y-3">
                  {monthTransactions.slice(-5).reverse().map((transaction) => {
                    const categories = transaction.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES
                    const category = categories[transaction.category as keyof typeof categories]
                    const Icon = category?.icon || Wallet

                    return (
                      <div key={transaction.id} className="flex items-center gap-2 sm:gap-3 p-2 sm:p-3 rounded-lg border">
                        <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center flex-shrink-0`}
                             style={{ backgroundColor: `${category?.color}20` }}>
                          <Icon className="w-4 h-4 sm:w-5 sm:h-5" style={{ color: category?.color }} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm sm:text-base font-medium truncate">{transaction.description || category?.label}</p>
                          <p className="text-xs sm:text-sm text-muted-foreground">
                            {format(transaction.date, 'dd.MM.yyyy HH:mm')}
                            {transaction.isGoalTransaction && (
                              <span className="ml-2 text-purple-600 dark:text-purple-400">• Операция с целью</span>
                            )}
                          </p>
                        </div>
                        <div className={`text-right ${
                          transaction.type === 'income' ? 'text-emerald-600' : 'text-red-600'
                        }`}>
                          <p className="text-sm sm:text-base font-semibold">
                            {transaction.type === 'income' ? '+' : '-'}
                            {transaction.amount.toLocaleString('ru-RU')} ₽
                          </p>
                        </div>
                      </div>
                    )
                  })}
                  
                  {monthTransactions.length === 0 && (
                    <div className="text-center py-6 sm:py-8 text-muted-foreground">
                      Нет транзакций за этот месяц
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Transactions Tab */}
        <TabsContent value="transactions" className="space-y-4 sm:space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <h3 className="text-base sm:text-lg font-semibold">Все транзакции</h3>
            
            <Dialog open={isAddTransactionOpen} onOpenChange={setIsAddTransactionOpen}>
              <DialogTrigger asChild>
                <Button className="gap-2 w-full sm:w-auto">
                  <Plus className="w-4 h-4" />
                  <span className="sm:hidden">Добавить</span>
                  <span className="hidden sm:inline">Добавить транзакцию</span>
                </Button>
              </DialogTrigger>
              <DialogContent className="w-[95vw] max-w-md mx-auto">
                <DialogHeader>
                  <DialogTitle>Новая транзакция</DialogTitle>
                  <DialogDescription>
                    Добавьте новую транзакцию доходов или расходов
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium">Тип</label>
                      <Select value={newTransaction.type} onValueChange={(value) => 
                        setNewTransaction(prev => ({ ...prev, type: value as 'income' | 'expense', category: '' }))
                      }>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="income">Доход</SelectItem>
                          <SelectItem value="expense">Расход</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-sm font-medium">Сумма</label>
                      <Input
                        type="number"
                        value={newTransaction.amount}
                        onChange={(e) => setNewTransaction(prev => ({ ...prev, amount: e.target.value }))}
                        placeholder="0"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-sm font-medium">Категория</label>
                    <Select value={newTransaction.category} onValueChange={(value) => 
                      setNewTransaction(prev => ({ ...prev, category: value }))
                    }>
                      <SelectTrigger>
                        <SelectValue placeholder="Выберите категорию" />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(
                          newTransaction.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES
                        ).map(([key, category]) => (
                          <SelectItem key={key} value={key}>
                            <span className="flex items-center gap-2">
                              <category.icon className="w-4 h-4" />
                              {category.label}
                            </span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="text-sm font-medium">Описание</label>
                    <Input
                      value={newTransaction.description}
                      onChange={(e) => setNewTransaction(prev => ({ ...prev, description: e.target.value }))}
                      placeholder="Описание транзакции"
                    />
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <Button onClick={addTransaction} className="flex-1">
                      Добавить
                    </Button>
                    <Button variant="outline" onClick={() => setIsAddTransactionOpen(false)}>
                      Отмена
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          <Card>
            <CardContent className="p-0">
              <div className="space-y-0">
                {monthTransactions.map((transaction) => {
                  const categories = transaction.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES
                  const category = categories[transaction.category as keyof typeof categories]
                  const Icon = category?.icon || Wallet

                  return (
                    <motion.div
                      key={transaction.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex items-center gap-2 sm:gap-3 p-3 sm:p-4 border-b last:border-b-0 hover:bg-muted/50"
                    >
                      <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center flex-shrink-0`}
                           style={{ backgroundColor: `${category?.color}20` }}>
                        <Icon className="w-4 h-4 sm:w-5 sm:h-5" style={{ color: category?.color }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm sm:text-base font-medium truncate">{transaction.description || category?.label}</p>
                        <p className="text-xs sm:text-sm text-muted-foreground">
                          {format(transaction.date, 'dd.MM.yyyy HH:mm')}
                          {transaction.isGoalTransaction && (
                            <span className="ml-2 text-purple-600 dark:text-purple-400">• Операция с целью</span>
                          )}
                        </p>
                      </div>
                      <div className={`text-right ${
                        transaction.type === 'income' ? 'text-emerald-600' : 'text-red-600'
                      }`}>
                        <p className="text-sm sm:text-base font-semibold">
                          {transaction.type === 'income' ? '+' : '-'}
                          {transaction.amount.toLocaleString('ru-RU')} ₽
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => deleteTransaction(transaction.id)}
                        className="text-muted-foreground hover:text-destructive w-8 h-8 p-0 flex-shrink-0"
                        disabled={transaction.isGoalTransaction}
                      >
                        <Trash2 className="w-3 h-3 sm:w-4 sm:h-4" />
                      </Button>
                    </motion.div>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Goals Tab */}
        <TabsContent value="goals" className="space-y-4 sm:space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <h3 className="text-base sm:text-lg font-semibold">Цели накоплений</h3>
            
            <Dialog open={isAddGoalOpen} onOpenChange={setIsAddGoalOpen}>
              <DialogTrigger asChild>
                <Button className="gap-2 w-full sm:w-auto">
                  <Plus className="w-4 h-4" />
                  <span className="sm:hidden">Добавить цель</span>
                  <span className="hidden sm:inline">Добавить цель</span>
                </Button>
              </DialogTrigger>
              <DialogContent className="w-[95vw] max-w-md mx-auto">
                <DialogHeader>
                  <DialogTitle>Новая цель накоплений</DialogTitle>
                  <DialogDescription>
                    Создайте новую цель для накоплений с определенной суммой и дедлайном
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium">Название</label>
                    <Input
                      value={newGoal.name}
                      onChange={(e) => setNewGoal(prev => ({ ...prev, name: e.target.value }))}
                      placeholder="Например: Отпуск в Европе"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Сумма цели</label>
                    <Input
                      type="number"
                      value={newGoal.targetAmount}
                      onChange={(e) => setNewGoal(prev => ({ ...prev, targetAmount: e.target.value }))}
                      placeholder="100000"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Дедлайн</label>
                    <Input
                      type="date"
                      value={newGoal.deadline}
                      onChange={(e) => setNewGoal(prev => ({ ...prev, deadline: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Описание</label>
                    <Input
                      value={newGoal.description}
                      onChange={(e) => setNewGoal(prev => ({ ...prev, description: e.target.value }))}
                      placeholder="Описание цели"
                    />
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <Button onClick={addSavingsGoal} className="flex-1">
                      Создать цель
                    </Button>
                    <Button variant="outline" onClick={() => setIsAddGoalOpen(false)}>
                      Отмена
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:gap-6">
            {savingsGoals.map((goal) => {
              const progress = (goal.currentAmount / goal.targetAmount) * 100
              const isCompleted = goal.currentAmount >= goal.targetAmount
              
              return (
                <motion.div
                  key={goal.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                >
                  <Card className={`${isCompleted ? 'border-emerald-500 bg-emerald-50/50' : ''}`}>
                    <CardHeader>
                      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                        <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                          <Target className={`w-4 h-4 sm:w-5 sm:h-5 ${isCompleted ? 'text-emerald-500' : 'text-blue-500'}`} />
                          {goal.name}
                        </CardTitle>
                        {isCompleted && (
                          <Badge className="bg-emerald-500">
                            Достигнута! 🎉
                          </Badge>
                        )}
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <div className="flex justify-between text-xs sm:text-sm mb-2">
                          <span>{goal.currentAmount.toLocaleString('ru-RU')} ₽</span>
                          <span>{goal.targetAmount.toLocaleString('ru-RU')} ₽</span>
                        </div>
                        <Progress value={Math.min(progress, 100)} className="h-3" />
                        <p className="text-xs text-muted-foreground mt-1">
                          {progress.toFixed(1)}% выполнено
                        </p>
                      </div>
                      
                      <div className="text-sm text-muted-foreground">
                        <p>Дедлайн: {format(goal.deadline, 'dd.MM.yyyy', { locale: ru })}</p>
                        {goal.description && <p>{goal.description}</p>}
                      </div>

                      <div className="flex gap-2">
                        <Input
                          type="number"
                          placeholder="Сумма"
                          className="flex-1"
                          id={`amount-${goal.id}`}
                        />
                        <Button
                          size="sm"
                          onClick={() => {
                            const input = document.getElementById(`amount-${goal.id}`) as HTMLInputElement
                            const amount = parseFloat(input.value) || 0
                            if (amount > 0) {
                              updateGoalAmount(goal.id, amount)
                              input.value = ''
                            }
                          }}
                          className="bg-gradient-to-r from-emerald-500 to-green-500"
                        >
                          Добавить
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            const input = document.getElementById(`amount-${goal.id}`) as HTMLInputElement
                            const amount = parseFloat(input.value) || 0
                            if (amount > 0 && amount <= goal.currentAmount) {
                              updateGoalAmount(goal.id, -amount)
                              input.value = ''
                            }
                          }}
                          className="border-orange-500 text-orange-600 hover:bg-orange-50"
                        >
                          Снять
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              )
            })}
          </div>

          {savingsGoals.length === 0 && (
            <Card>
              <CardContent className="text-center py-12">
                <Target className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">
                  Нет целей накоплений. Создайте первую цель!
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}