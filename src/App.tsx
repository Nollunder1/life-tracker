import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarProvider, SidebarTrigger } from './components/ui/sidebar'
import { Sheet, SheetContent, SheetTrigger } from './components/ui/sheet'
import { Button } from './components/ui/button'
import { HabitsTracker } from './components/HabitsTracker'
import { DayPlanner } from './components/DayPlanner'
import { FinanceTracker } from './components/FinanceTracker'
import { Target, Menu, LogOut, UserRound } from 'lucide-react'

// Импорты из модулей приложения
import { useIsMobile, useTodayStats } from './components/app/hooks'
import { ActiveSection } from './components/app/types'
import { createMenuItems } from './components/app/constants'
import { 
  Logo, 
  NavigationMenu, 
  AchievementCard, 
  BackgroundAnimations, 
  FloatingParticles 
} from './components/app/components'
import Profile from './components/Profile'
import Scheduler from './components/scheduler/Scheduler'
import Invitations from './components/Invitations'
import { AuthProvider, useAuth } from './components/auth/AuthContext'
import { Avatar, AvatarFallback, AvatarImage } from './components/ui/avatar'

function AppShell() {
  const [activeSection, setActiveSection] = useState<ActiveSection>('habits')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const isMobile = useIsMobile()
  const { todayIncompleteHabits, todayIncompleteTasks, updateStats } = useTodayStats()
  const { user, logout } = useAuth()

  // Обновляем статистику при смене раздела
  useEffect(() => {
    updateStats()
  }, [activeSection])

  const menuItems = createMenuItems(todayIncompleteHabits, todayIncompleteTasks)

  useEffect(() => {
    const handler = (ev: Event) => {
      const anyEv = ev as CustomEvent
      const target = anyEv.detail as ActiveSection
      if (target) setActiveSection(target)
    }
    window.addEventListener('app:navigate', handler as EventListener)
    return () => window.removeEventListener('app:navigate', handler as EventListener)
  }, [])

  const renderContent = () => {
    switch (activeSection) {
      case 'habits':
        return <HabitsTracker />
      case 'planner':
        return <DayPlanner />
      case 'finance':
        return <FinanceTracker />
      case 'profile':
        return <Profile />
      case 'scheduler':
        return <Scheduler />
      case 'invitations':
        return <Invitations />
      default:
        return <HabitsTracker />
    }
  }

  const handleMenuItemClick = (sectionId: ActiveSection) => {
    setActiveSection(sectionId)
    setMobileMenuOpen(false)
  }

  if (isMobile) {
    return (
      <div className="min-h-screen flex flex-col w-full relative overflow-hidden">
        <BackgroundAnimations />

        {/* Mobile Header */}
        <motion.header 
          className="border-b border-white/20 dark:border-white/10 bg-white/30 dark:bg-black/20 backdrop-blur-xl sticky top-0 z-50"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="flex items-center justify-between px-4 py-4">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-r from-indigo-500 to-purple-500 flex items-center justify-center">
                <Target className="w-4 h-4 text-white" />
              </div>
              <div>
                <h1 className="font-bold text-lg text-gradient">
                  {menuItems.find(item => item.id === activeSection)?.shortLabel}
                </h1>
              </div>
            </div>

            {/* Mobile Menu Trigger */}
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button 
                  variant="ghost" 
                  size="sm"
                  className="hover:bg-white/20 dark:hover:bg-white/10 p-2 rounded-lg transition-colors"
                >
                  <Menu className="w-5 h-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-80 glass-effect border-l border-white/20 dark:border-white/10">
                <div className="flex flex-col h-full">
                  <div className="border-b border-white/20 dark:border-white/10 pb-4 mb-6">
                    <Logo />
                  </div>
                  
                  <div className="flex-1">
                    <NavigationMenu 
                      menuItems={menuItems}
                      activeSection={activeSection}
                      isMobile={isMobile}
                      onItemClick={handleMenuItemClick}
                      setActiveSection={setActiveSection}
                    />
                  </div>
                  
                  <AchievementCard />
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </motion.header>

        {/* Main Content */}
        <main className="flex-1 overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeSection}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
              className="h-full overflow-auto"
            >
              {renderContent()}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Mobile Bottom Navigation */}
        <motion.nav 
          className="border-t border-white/20 dark:border-white/10 bg-white/30 dark:bg-black/20 backdrop-blur-xl"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          <div className="flex items-center justify-around px-4 py-2">
            {menuItems.map((item) => (
              <motion.button
                key={item.id}
                onClick={() => setActiveSection(item.id)}
                className={`flex flex-col items-center gap-1 py-2 px-3 rounded-xl transition-all duration-300 relative ${
                  activeSection === item.id 
                    ? 'bg-white/30 dark:bg-white/10 shadow-lg' 
                    : 'hover:bg-white/20 dark:hover:bg-white/5'
                }`}
                whileTap={{ scale: 0.95 }}
              >
                <div className={`w-6 h-6 flex items-center justify-center relative`}>
                  <item.icon className={`w-5 h-5 ${activeSection === item.id ? item.color : 'text-muted-foreground'}`} />
                  {item.badge && (
                    <div className="absolute -top-2 -right-2 w-4 h-4 bg-gradient-to-r from-pink-500 to-violet-500 rounded-full flex items-center justify-center">
                      <span className="text-xs text-white font-medium">{item.badge}</span>
                    </div>
                  )}
                </div>
                <span className={`text-xs font-medium ${
                  activeSection === item.id ? item.color : 'text-muted-foreground'
                }`}>
                  {item.shortLabel}
                </span>
              </motion.button>
            ))}
          </div>
        </motion.nav>

        <FloatingParticles count={10} />
      </div>
    )
  }

  // Desktop Layout
  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full relative overflow-hidden">
        <BackgroundAnimations />

        <Sidebar variant="inset" className="glass-effect border-r-0">
          <SidebarContent className="bg-transparent">
            <SidebarGroup>
              <SidebarGroupLabel className="px-6 py-4">
                <Logo />
              </SidebarGroupLabel>
              
              <SidebarGroupContent className="mt-6 px-3">
                <NavigationMenu 
                  menuItems={menuItems}
                  activeSection={activeSection}
                  isMobile={isMobile}
                  setActiveSection={setActiveSection}
                />
              </SidebarGroupContent>
            </SidebarGroup>
            
            <SidebarGroup className="mt-auto">
              <SidebarGroupContent>
                <div className="mx-3 mb-4 p-3 bg-white/20 dark:bg-white/10 rounded-xl border border-white/20 flex items-center gap-3">
                  <Avatar className="size-10">
                    {user?.avatarDataUrl ? <AvatarImage src={user.avatarDataUrl} alt="avatar" /> : <AvatarFallback>U</AvatarFallback>}
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium truncate">{user?.nickname || 'Гость'}</div>
                    <div className="text-xs text-muted-foreground truncate">{user ? 'В сети' : 'Не авторизован'}</div>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => setActiveSection('profile')}><UserRound className="w-4 h-4" /></Button>
                    {user && <Button size="sm" variant="outline" onClick={logout}><LogOut className="w-4 h-4" /></Button>}
                  </div>
                </div>
                <AchievementCard />
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
        </Sidebar>

        <main className="flex-1 flex flex-col">
          <motion.header 
            className="border-b border-white/20 dark:border-white/10 bg-white/30 dark:bg-black/20 backdrop-blur-xl"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="flex items-center justify-between px-6 py-4">
              <div className="flex items-center gap-4">
                <SidebarTrigger className="hover:bg-white/20 dark:hover:bg-white/10 p-2 rounded-lg transition-colors" />
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-r from-indigo-500 to-purple-500 flex items-center justify-center">
                    <Target className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <h1 className="font-bold text-lg text-gradient">
                      {menuItems.find(item => item.id === activeSection)?.label}
                    </h1>
                  </div>
                </div>
              </div>
            </div>
          </motion.header>
          
          <div className="flex-1 overflow-auto">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeSection}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.3 }}
                className="h-full"
              >
                {renderContent()}
              </motion.div>
            </AnimatePresence>
          </div>
        </main>

        <FloatingParticles count={20} />
      </div>
    </SidebarProvider>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  )
}