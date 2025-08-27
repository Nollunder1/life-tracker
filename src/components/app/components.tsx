import React from 'react'
import { motion } from 'motion/react'
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from '../ui/sidebar'
import { Badge } from '../ui/badge'
import { Trophy, Zap, Sparkles } from 'lucide-react'
import { ActiveSection, MenuItem } from './types'

interface LogoProps {
  className?: string
}

export const Logo = ({ className = "" }: LogoProps) => (
  <motion.div 
    className={`flex items-center gap-3 ${className}`}
    initial={{ opacity: 0, x: -20 }}
    animate={{ opacity: 1, x: 0 }}
    transition={{ duration: 0.5 }}
  >
    <div className="relative">
      <div className="w-10 h-10 rounded-xl bg-gradient-to-r from-violet-500 via-purple-500 to-blue-500 flex items-center justify-center shadow-lg animate-pulse-glow">
        <Zap className="w-5 h-5 text-white" />
      </div>
      <div className="absolute -top-1 -right-1 w-4 h-4 bg-yellow-400 rounded-full flex items-center justify-center">
        <Sparkles className="w-2 h-2 text-yellow-800" />
      </div>
    </div>
    <div>
      <span className="font-bold text-lg text-gradient">LifeTracker</span>
      <p className="text-xs text-muted-foreground">Ваш личный помощник</p>
    </div>
  </motion.div>
)

interface NavigationMenuProps {
  menuItems: MenuItem[]
  activeSection: ActiveSection
  isMobile: boolean
  onItemClick?: (id: ActiveSection) => void
  setActiveSection: (section: ActiveSection) => void
}

export const NavigationMenu = ({ 
  menuItems, 
  activeSection, 
  isMobile, 
  onItemClick, 
  setActiveSection 
}: NavigationMenuProps) => (
  <SidebarMenu>
    {menuItems.map((item, index) => (
      <SidebarMenuItem key={item.id}>
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: index * 0.1 }}
        >
          <SidebarMenuButton
            onClick={() => onItemClick ? onItemClick(item.id) : setActiveSection(item.id)}
            isActive={activeSection === item.id}
            className={`w-full justify-between group hover:bg-white/20 dark:hover:bg-white/5 rounded-xl py-6 px-4 mb-2 transition-all duration-300 ${
              activeSection === item.id 
                ? 'bg-white/30 dark:bg-white/10 shadow-lg border border-white/20 dark:border-white/10' 
                : 'hover:scale-[1.02]'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-lg ${item.bgColor} flex items-center justify-center transition-transform group-hover:scale-110`}>
                <item.icon className={`w-5 h-5 ${item.color}`} />
              </div>
              <div className="text-left">
                <span className="font-medium">{isMobile ? item.shortLabel : item.label}</span>
              </div>
            </div>
            {item.badge && (
              <motion.div
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
              >
                <Badge variant="secondary" className="bg-gradient-to-r from-pink-500 to-violet-500 text-white border-0 shadow-md">
                  {item.badge}
                </Badge>
              </motion.div>
            )}
          </SidebarMenuButton>
        </motion.div>
      </SidebarMenuItem>
    ))}
  </SidebarMenu>
)

export const AchievementCard = () => (
  <motion.div 
    className="mx-3 mb-4 p-4 bg-gradient-to-r from-emerald-500/10 via-blue-500/10 to-purple-500/10 backdrop-blur-sm rounded-xl border border-white/20 dark:border-white/10"
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.5, delay: 0.4 }}
  >
    <div className="flex items-center gap-3 mb-2">
      <div className="w-8 h-8 rounded-lg bg-gradient-to-r from-yellow-400 to-orange-500 flex items-center justify-center">
        <Trophy className="w-4 h-4 text-white" />
      </div>
      <span className="font-medium text-emerald-600 dark:text-emerald-400">Достижения</span>
    </div>
    <p className="text-sm text-muted-foreground mb-3">
      7 дней подряд! Продолжай в том же духе! 🎉
    </p>
    <div className="flex items-center gap-2">
      <div className="flex-1 bg-white/20 dark:bg-white/10 rounded-full h-2">
        <motion.div 
          className="bg-gradient-to-r from-emerald-400 to-blue-500 h-2 rounded-full"
          initial={{ width: 0 }}
          animate={{ width: '70%' }}
          transition={{ duration: 1, delay: 0.8 }}
        />
      </div>
      <span className="text-xs text-muted-foreground">70%</span>
    </div>
  </motion.div>
)

export const BackgroundAnimations = () => (
  <div className="fixed inset-0 pointer-events-none">
    <div className="absolute top-20 left-10 sm:left-20 w-32 h-32 sm:w-72 sm:h-72 bg-gradient-to-r from-purple-400 to-pink-400 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-float"></div>
    <div className="absolute top-40 right-10 sm:right-20 w-32 h-32 sm:w-72 sm:h-72 bg-gradient-to-r from-yellow-400 to-red-400 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-float" style={{ animationDelay: '2s' }}></div>
    <div className="absolute -bottom-8 left-20 sm:left-40 w-32 h-32 sm:w-72 sm:h-72 bg-gradient-to-r from-green-400 to-blue-400 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-float" style={{ animationDelay: '4s' }}></div>
  </div>
)

interface FloatingParticlesProps {
  count?: number
}

export const FloatingParticles = ({ count = 10 }: FloatingParticlesProps) => (
  <div className="fixed inset-0 pointer-events-none">
    {Array.from({ length: count }).map((_, i) => (
      <motion.div
        key={i}
        className="absolute w-1 h-1 bg-white/30 rounded-full"
        style={{
          left: `${Math.random() * 100}%`,
          top: `${Math.random() * 100}%`,
        }}
        animate={{
          y: [0, count > 15 ? -100 : -50, 0],
          opacity: [0, 1, 0],
        }}
        transition={{
          duration: Math.random() * 3 + 2,
          repeat: Infinity,
          delay: Math.random() * 2,
          ease: "easeInOut",
        }}
      />
    ))}
  </div>
)