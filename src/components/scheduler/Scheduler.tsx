import React, { useEffect, useMemo, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { Textarea } from '../ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '../ui/dialog'
import { Badge } from '../ui/badge'
import { useAuth, InvitationStatus, MeetingSlot, TimeRange, UserProfile, Weekday } from '../auth/AuthContext'
import { startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, format, getDay } from 'date-fns'
import { ru } from 'date-fns/locale'
import { Calendar as DayCalendar } from '../ui/calendar'
import { motion } from 'motion/react'

function parseTime(t: string) {
  const [h,m] = t.split(':').map(Number)
  return h*60 + m
}

function overlap(a: TimeRange, b: TimeRange) {
  return parseTime(a.start) < parseTime(b.end) && parseTime(b.start) < parseTime(a.end)
}

function within(range: TimeRange, t: TimeRange) {
  return parseTime(t.start) >= parseTime(range.start) && parseTime(t.end) <= parseTime(range.end)
}

function slotBlocksSleep(sleep: TimeRange, slot: TimeRange) {
  // сон может пересекать границу суток; считаем простой случай: если start < end
  if (parseTime(sleep.start) < parseTime(sleep.end)) {
    return overlap(sleep, slot)
  }
  // иначе блокирует с 00:00..end и start..24:00
  const block1 = { start: '00:00', end: sleep.end }
  const block2 = { start: sleep.start, end: '24:00' }
  return overlap(block1 as TimeRange, slot) || overlap(block2 as TimeRange, slot)
}

function getUserBusyBlocks(user: UserProfile, date: Date): TimeRange[] {
  const weekday: Weekday = (getDay(date) as Weekday)
  const res: TimeRange[] = []
  if (user.schedule.work && user.schedule.work.days.includes(weekday)) res.push(user.schedule.work.time)
  if (user.schedule.study && user.schedule.study.days.includes(weekday)) res.push(user.schedule.study.time)
  // Сон всегда
  // для текущего дня берем сон как ежедневный блок
  res.push(user.schedule.sleep)
  return res
}

function hasFreeWindow(user: UserProfile, date: Date, desired: TimeRange, meetings: MeetingSlot[]): boolean {
  const dayMeetings = meetings.filter(m => m.dateISO === format(date, 'yyyy-MM-dd'))
  const busy: TimeRange[] = getUserBusyBlocks(user, date)
  busy.push(...dayMeetings.map(m => ({ start: m.start, end: minutesToEnd(m.start, m.durationMin) })))
  // проверяем, существует ли любой подинтервал внутри desired, который не пересекается с busy и имеет длительность хотя бы 30 минут
  // для простоты: если desired не пересекается ни с одним busy -> true
  const intersects = busy.some(b => overlap(b, desired) || slotBlocksSleep(b as any, desired))
  return !intersects
}

function minutesToEnd(start: string, dur: number) {
  const s = parseTime(start)
  const e = s + dur
  const h = Math.floor(e/60)
  const m = e%60
  return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`
}

function availabilityColorForGroup(users: UserProfile[], date: Date, desired: TimeRange, meetingsByUser: Record<string, MeetingSlot[]>) {
  let allFree = true
  let importantExists = false
  for (const u of users) {
    const free = hasFreeWindow(u, date, desired, meetingsByUser[u.id] || [])
    if (!free) allFree = false
    // важное: считаем важными встречи с title содержащим 'важ'
    const dayMeetings = (meetingsByUser[u.id] || []).filter(m => m.dateISO === format(date, 'yyyy-MM-dd'))
    if (dayMeetings.some(m => /важ/i.test(m.title))) importantExists = true
  }
  if (allFree) return 'green'
  if (importantExists) return 'red'
  return 'yellow'
}

export default function Scheduler() {
  const { user, users, meetings, sendInvitation, invitations, respondInvitation } = useAuth()
  const [selectedDate, setSelectedDate] = useState<Date>(new Date())
  const [timeStart, setTimeStart] = useState('10:00')
  const [timeEnd, setTimeEnd] = useState('18:00')
  const [duration, setDuration] = useState('60')
  const [recipientId, setRecipientId] = useState<string>('')
  const [groupMemberIds, setGroupMemberIds] = useState<string[]>([])
  const [selectedGroupId, setSelectedGroupId] = useState<string>('')
  const [place, setPlace] = useState('')
  const [description, setDescription] = useState('')
  const [link, setLink] = useState('')
  const [focusInvitationId, setFocusInvitationId] = useState<string | null>(null)

  const desired: TimeRange = { start: timeStart, end: timeEnd }

  const monthDays = useMemo(() => eachDayOfInterval({ start: startOfMonth(selectedDate), end: endOfMonth(selectedDate) }), [selectedDate])

  const meetingsByUser = useMemo(() => {
    const map: Record<string, MeetingSlot[]> = {}
    for (const u of users) {
      const raw = localStorage.getItem('meetings:' + u.id)
      map[u.id] = raw ? JSON.parse(raw) : []
    }
    return map
  }, [users, selectedDate])

  const groupUsers = users.filter(u => groupMemberIds.includes(u.id))

  useEffect(() => {
    const gotoId = localStorage.getItem('scheduler:goto')
    if (gotoId) {
      localStorage.removeItem('scheduler:goto')
      const inv = invitations.find(i => i.id === gotoId)
      if (inv) {
        setSelectedDate(new Date(inv.dateISO))
        setTimeStart(inv.start)
        setDuration(String(inv.durationMin))
        setFocusInvitationId(inv.id)
      }
    }
  }, [invitations])

  const colorForDate = (date: Date) => {
    if (!user) return 'neutral'
    if (groupUsers.length > 0) {
      return availabilityColorForGroup([user, ...groupUsers], date, desired, meetingsByUser)
    }
    const free = hasFreeWindow(user, date, desired, meetingsByUser[user.id] || meetings)
    return free ? 'green' : 'neutral'
  }

  const [isInviteOpen, setInviteOpen] = useState(false)

  const onPropose = () => {
    if (!user) return
    const dateISO = format(selectedDate, 'yyyy-MM-dd')
    const recips = groupUsers.length > 0 ? groupUsers.map(u => u.id) : recipientId ? [recipientId] : []
    if (recips.length === 0) return
    const inv = sendInvitation({
      recipientIds: recips,
      dateISO,
      start: timeStart,
      durationMin: parseInt(duration, 10) || 60,
      place: place || undefined,
      description: description || undefined,
      link: link || undefined,
    })
    if (inv) setInviteOpen(false)
  }

  return (
    <div className="p-3 sm:p-6 max-w-6xl mx-auto space-y-4">
      <Card className="glass-effect border-white/20">
        <CardHeader>
          <CardTitle>Планировщик встреч</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-2">
              <label className="text-sm font-medium">Диапазон времени</label>
              <div className="grid grid-cols-2 gap-2">
                <Input type="time" value={timeStart} onChange={(e) => setTimeStart(e.target.value)} className="bg-white/50 dark:bg-white/5 border-white/20" />
                <Input type="time" value={timeEnd} onChange={(e) => setTimeEnd(e.target.value)} className="bg-white/50 dark:bg-white/5 border-white/20" />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Длительность (мин)</label>
              <Select value={duration} onValueChange={setDuration}>
                <SelectTrigger className="bg-white/50 dark:bg-white/5 border-white/20">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {['30','45','60','90','120'].map(v => <SelectItem key={v} value={v}>{v}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Друг для приглашения (или выберите группу ниже)</label>
              <Select value={recipientId} onValueChange={setRecipientId}>
                <SelectTrigger className="bg-white/50 dark:bg-white/5 border-white/20">
                  <SelectValue placeholder="Выберите друга" />
                </SelectTrigger>
                <SelectContent>
                  {users.filter(u => user && user.friends.includes(u.id)).map(u => (
                    <SelectItem key={u.id} value={u.id}>{u.nickname}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Группа (опционально)</label>
            {user && user.groups && user.groups.length > 0 && (
              <Select value={selectedGroupId} onValueChange={(v) => { setSelectedGroupId(v); const g = user.groups.find(g => g.id === v); setGroupMemberIds(g ? g.memberIds.filter(id => id !== user.id) : []) }}>
                <SelectTrigger className="bg-white/50 dark:bg-white/5 border-white/20">
                  <SelectValue placeholder="Выберите группу" />
                </SelectTrigger>
                <SelectContent>
                  {user.groups.map(g => (
                    <SelectItem key={g.id} value={g.id}>{g.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            <div className="flex flex-wrap gap-2">
              {users.filter(u => user && user.friends.includes(u.id)).map(u => {
                const active = groupMemberIds.includes(u.id)
                return (
                  <Button key={u.id} type="button" size="sm" variant={active ? 'default' : 'outline'} onClick={() => setGroupMemberIds(prev => active ? prev.filter(id => id !== u.id) : [...prev, u.id])}>
                    {u.nickname}
                  </Button>
                )
              })}
              {groupMemberIds.length > 0 && (
                <Badge className="ml-2">Участников: {groupMemberIds.length}</Badge>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="glass-effect rounded-xl border border-white/20">
              <DayCalendar
                mode="single"
                selected={selectedDate}
                onSelect={(d) => d && setSelectedDate(d)}
                showOutsideDays
                className="rounded-md"
                modifiers={{}}
                modifiersClassNames={{}}
              />
            </div>

            <div className="grid grid-cols-7 gap-2">
              {monthDays.map((d, idx) => {
                const color = colorForDate(d)
                const isSel = isSameDay(d, selectedDate)
                const colorCls = color === 'green' ? 'bg-emerald-500/20 border-emerald-500' : color === 'yellow' ? 'bg-yellow-500/20 border-yellow-500' : color === 'red' ? 'bg-red-500/20 border-red-500' : 'bg-white/10 border-white/10'
                return (
                  <motion.button key={idx} onClick={() => setSelectedDate(d)} whileTap={{ scale: 0.97 }} className={`p-2 rounded-md border text-left ${colorCls} ${isSel ? 'ring-2 ring-offset-0 ring-blue-400' : ''}`}>
                    <div className="text-xs text-muted-foreground">{format(d, 'd MMM', { locale: ru })}</div>
                    <div className="mt-2 text-xs">
                      {color === 'green' && <span className="text-emerald-600">Есть окна</span>}
                      {color === 'yellow' && <span className="text-yellow-700">Частично заняты</span>}
                      {color === 'red' && <span className="text-red-700">Важная занятость</span>}
                      {color === 'neutral' && <span className="text-muted-foreground">Недоступно</span>}
                    </div>
                  </motion.button>
                )
              })}
            </div>
          </div>

          {focusInvitationId && (
            <Card className="glass-effect border-white/20">
              <CardHeader>
                <CardTitle>Приглашение на выбранную дату</CardTitle>
              </CardHeader>
              <CardContent className="flex gap-2">
                <Button onClick={() => { respondInvitation(focusInvitationId, 'accepted'); setFocusInvitationId(null) }}>Принять</Button>
                <Button variant="outline" onClick={() => { respondInvitation(focusInvitationId, 'declined'); setFocusInvitationId(null) }}>Отклонить</Button>
              </CardContent>
            </Card>
          )}

          <Dialog open={isInviteOpen} onOpenChange={setInviteOpen}>
            <DialogTrigger asChild>
              <Button disabled={!recipientId && groupMemberIds.length === 0 || colorForDate(selectedDate) === 'neutral'}>Предложить встречу</Button>
            </DialogTrigger>
            <DialogContent className="glass-effect border-white/20 w-[95vw] max-w-xl">
              <DialogHeader>
                <DialogTitle>Новое приглашение</DialogTitle>
                <DialogDescription>Дата: {format(selectedDate, 'd MMMM yyyy', { locale: ru })} — время: {timeStart}</DialogDescription>
              </DialogHeader>
              <div className="space-y-3">
                <div>
                  <label className="text-sm font-medium">Место</label>
                  <Input value={place} onChange={(e) => setPlace(e.target.value)} className="bg-white/50 dark:bg-white/5 border-white/20" />
                </div>
                <div>
                  <label className="text-sm font-medium">Описание</label>
                  <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} className="bg-white/50 dark:bg-white/5 border-white/20" />
                </div>
                <div>
                  <label className="text-sm font-medium">Ссылка (опционально)</label>
                  <Input value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://" className="bg-white/50 dark:bg-white/5 border-white/20" />
                </div>
                <div className="flex gap-2 justify-end">
                  <Button variant="outline" onClick={() => setInviteOpen(false)}>Отмена</Button>
                  <Button onClick={onPropose}>Отправить</Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </CardContent>
      </Card>

      {groupMemberIds.length > 0 && (
        <Card className="glass-effect border-white/20">
          <CardHeader>
            <CardTitle>Детализация доступности</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {groupUsers.map(u => {
              const free = hasFreeWindow(u, selectedDate, desired, meetingsByUser[u.id] || [])
              // имитируем желтый статус если есть другие планы без важности
              const dayMeetings = (meetingsByUser[u.id] || []).filter(m => m.dateISO === format(selectedDate, 'yyyy-MM-dd'))
              const important = dayMeetings.some(m => /важ/i.test(m.title))
              const status = free ? 'green' : important ? 'red' : 'yellow'
              const colorCls = status === 'green' ? 'bg-emerald-500' : status === 'yellow' ? 'bg-yellow-500' : 'bg-red-500'
              const textCls = status === 'green' ? 'text-emerald-600' : status === 'yellow' ? 'text-yellow-700' : 'text-red-600'
              return (
                <div key={u.id} className="flex items-center gap-2">
                  <span className={`w-3 h-3 rounded-full ${colorCls}`} />
                  <span className={textCls}>{u.nickname}</span>
                </div>
              )
            })}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
