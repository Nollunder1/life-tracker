import React, { useMemo, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Button } from './ui/button'
import { Badge } from './ui/badge'
import { useAuth } from './auth/AuthContext'
import { format } from 'date-fns'
import { ru } from 'date-fns/locale'

export default function Invitations() {
  const { user, invitations, users, setInvitationViewed, respondInvitation } = useAuth()
  if (!user) return <div className="p-6">Войдите в профиль</div>

  const myInvs = invitations.filter(i => i.recipientIds.includes(user.id)).sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

  const handleView = (id: string) => {
    setInvitationViewed(id)
    // Сохраняем желаемую дату для перехода в планировщик встреч
    localStorage.setItem('scheduler:goto', id)
    window.dispatchEvent(new CustomEvent('app:navigate', { detail: 'scheduler' }))
  }

  return (
    <div className="p-3 sm:p-6 max-w-4xl mx-auto space-y-4">
      <Card className="glass-effect border-white/20">
        <CardHeader>
          <CardTitle>Мои приглашения</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {myInvs.length === 0 && <div className="text-muted-foreground">Нет приглашений</div>}
          {myInvs.map(inv => {
            const from = users.find(u => u.id === inv.fromUserId)
            const status = inv.statusByUser[user.id]
            return (
              <div key={inv.id} className="p-3 border rounded-xl border-white/10 flex items-center justify-between">
                <div>
                  <div className="font-medium">От: {from?.nickname || 'Неизвестно'}</div>
                  <div className="text-sm text-muted-foreground">{format(new Date(inv.dateISO), 'd MMMM yyyy', { locale: ru })}, {inv.start} • {inv.durationMin} мин</div>
                  {inv.place && <div className="text-sm">Место: {inv.place}</div>}
                  {inv.description && <div className="text-sm">{inv.description}</div>}
                  {inv.link && <a href={inv.link} target="_blank" className="text-sm text-blue-600 underline">Ссылка</a>}
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary">{status === 'pending' ? 'Новое' : status === 'accepted' ? 'Принято' : 'Отклонено'}</Badge>
                  {status === 'pending' && (
                    <>
                      <Button size="sm" onClick={() => respondInvitation(inv.id, 'accepted')}>Принять</Button>
                      <Button size="sm" variant="outline" onClick={() => respondInvitation(inv.id, 'declined')}>Отклонить</Button>
                    </>
                  )}
                  <Button size="sm" variant="ghost" onClick={() => handleView(inv.id)}>Посмотреть в календаре</Button>
                </div>
              </div>
            )
          })}
        </CardContent>
      </Card>
    </div>
  )
}
