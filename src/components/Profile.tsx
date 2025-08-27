import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Input } from './ui/input'
import { Button } from './ui/button'
import { Label } from './ui/label'
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select'
import { motion } from 'motion/react'
import { useAuth, TimeRange, WeeklyBlock, Weekday } from './auth/AuthContext'

const days: { value: Weekday, label: string }[] = [
  { value: 1, label: 'Пн' },
  { value: 2, label: 'Вт' },
  { value: 3, label: 'Ср' },
  { value: 4, label: 'Чт' },
  { value: 5, label: 'Пт' },
  { value: 6, label: 'Сб' },
  { value: 0, label: 'Вс' },
]

function timeOptions() {
  const opts: string[] = []
  for (let h = 0; h < 24; h++) {
    for (let m of [0, 30]) {
      const hh = String(h).padStart(2, '0')
      const mm = String(m).padStart(2, '0')
      opts.push(`${hh}:${mm}`)
    }
  }
  return opts
}

function MultiDaySelector({value, onChange}: { value: Weekday[]; onChange: (d: Weekday[]) => void }){
  const toggle = (d: Weekday) => {
    const set = new Set(value)
    if (set.has(d)) set.delete(d) else set.add(d)
    onChange(Array.from(set))
  }
  return (
    <div className="flex gap-2 flex-wrap">
      {days.map(d => (
        <Button key={d.value} type="button" variant={value.includes(d.value) ? 'default' : 'outline'} size="sm" onClick={() => toggle(d.value)}>
          {d.label}
        </Button>
      ))}
    </div>
  )
}

function TimeRangePicker({ value, onChange }: { value: TimeRange; onChange: (t: TimeRange) => void }){
  const opts = useMemo(() => timeOptions(), [])
  return (
    <div className="grid grid-cols-2 gap-2">
      <Select value={value.start} onValueChange={(v) => onChange({ ...value, start: v })}>
        <SelectTrigger className="bg-white/50 dark:bg-white/5 border-white/20">
          <SelectValue placeholder="Начало" />
        </SelectTrigger>
        <SelectContent>
          {opts.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}
        </SelectContent>
      </Select>
      <Select value={value.end} onValueChange={(v) => onChange({ ...value, end: v })}>
        <SelectTrigger className="bg-white/50 dark:bg-white/5 border-white/20">
          <SelectValue placeholder="Окончание" />
        </SelectTrigger>
        <SelectContent>
          {opts.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  )
}

export default function Profile() {
  const { user, updateProfile, users, login, register } = useAuth()
  const [nickname, setNickname] = useState(user?.nickname || '')
  const [avatar, setAvatar] = useState<string | undefined>(user?.avatarDataUrl)
  const fileRef = useRef<HTMLInputElement | null>(null)

  const [work, setWork] = useState<WeeklyBlock | null>(user?.schedule.work || { days: [1,2,3,4,5], time: { start: '09:00', end: '18:00' }})
  const [study, setStudy] = useState<WeeklyBlock | null>(user?.schedule.study || null)
  const [sleep, setSleep] = useState<TimeRange>(user?.schedule.sleep || { start: '23:30', end: '07:30' })

  useEffect(() => {
    if (user) {
      setNickname(user.nickname)
      setAvatar(user.avatarDataUrl)
      setWork(user.schedule.work)
      setStudy(user.schedule.study)
      setSleep(user.schedule.sleep)
    }
  }, [user?.id])

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => setAvatar(reader.result as string)
    reader.readAsDataURL(file)
  }

  const save = () => {
    updateProfile({ nickname, avatarDataUrl: avatar, schedule: { work, study, sleep } })
  }

  // Simple local auth selector if no user registered yet
  const [selectedUserId, setSelectedUserId] = useState('')
  const quickLogin = () => { if (selectedUserId) login(selectedUserId) }
  const quickRegister = () => {
    register({ nickname: nickname || 'Новый пользователь', avatarDataUrl: avatar, schedule: { work, study, sleep } })
  }

  // Friends management
  const others = users.filter(u => u.id !== user?.id)
  const isFriend = (id: string) => !!user?.friends.includes(id)
  const addFriend = (id: string) => {
    if (!user) return
    const next = Array.from(new Set([...(user.friends||[]), id]))
    updateProfile({ friends: next })
  }
  const removeFriend = (id: string) => {
    if (!user) return
    const next = (user.friends||[]).filter(fid => fid !== id)
    updateProfile({ friends: next })
  }

  // Groups
  const [groupName, setGroupName] = useState('')
  const [groupMembers, setGroupMembers] = useState<string[]>([])
  const createGroupLocal = () => {
    if (!user) return
    const trimmed = groupName.trim()
    if (!trimmed || groupMembers.length === 0) return
    const newGroup = { id: crypto.randomUUID(), name: trimmed, memberIds: Array.from(new Set([user.id, ...groupMembers])) }
    updateProfile({ groups: [...(user.groups||[]), newGroup] })
    setGroupName('')
    setGroupMembers([])
  }

  return (
    <div className="p-3 sm:p-6 max-w-4xl mx-auto space-y-6">
      <Card className="glass-effect border-white/20">
        <CardHeader>
          <CardTitle>Профиль</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center gap-4">
            <Avatar className="size-16">
              {avatar ? <AvatarImage src={avatar} alt="avatar" /> : <AvatarFallback>U</AvatarFallback>}
            </Avatar>
            <div className="space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-center">
                <Label className="sm:text-right">Никнейм</Label>
                <Input value={nickname} onChange={(e) => setNickname(e.target.value)} className="sm:col-span-2 bg-white/50 dark:bg-white/5 border-white/20" />
              </div>
              <div className="flex gap-2">
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
                <Button type="button" variant="outline" onClick={() => fileRef.current?.click()}>Загрузить аватар</Button>
                <Button type="button" variant="outline" onClick={() => setAvatar(undefined)}>Удалить</Button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Card className="glass-effect border-white/20">
              <CardHeader>
                <CardTitle className="text-base">Работа</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <MultiDaySelector value={work?.days || []} onChange={(d) => setWork({ ...(work||{days:[], time:{start:'09:00', end:'18:00'}}), days: d })} />
                <TimeRangePicker value={work?.time || { start: '09:00', end: '18:00' }} onChange={(t) => setWork({ ...(work||{days:[1,2,3,4,5], time:{start:'09:00', end:'18:00'}}), time: t })} />
                <div className="flex gap-2">
                  <Button type="button" variant="outline" onClick={() => setWork(null)}>Очистить</Button>
                </div>
              </CardContent>
            </Card>

            <Card className="glass-effect border-white/20">
              <CardHeader>
                <CardTitle className="text-base">Учеба</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <MultiDaySelector value={study?.days || []} onChange={(d) => setStudy({ ...(study||{days:[], time:{start:'18:30', end:'21:30'}}), days: d })} />
                <TimeRangePicker value={study?.time || { start: '18:30', end: '21:30' }} onChange={(t) => setStudy({ ...(study||{days:[2,4], time:{start:'18:30', end:'21:30'}}), time: t })} />
                <div className="flex gap-2">
                  <Button type="button" variant="outline" onClick={() => setStudy(null)}>Очистить</Button>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="glass-effect border-white/20">
            <CardHeader>
              <CardTitle className="text-base">Сон (ежедневно)</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <TimeRangePicker value={sleep} onChange={setSleep} />
            </CardContent>
          </Card>

          <div className="flex gap-2 justify-end">
            <Button onClick={save} className="bg-gradient-to-r from-emerald-500 to-blue-500">Сохранить</Button>
          </div>
        </CardContent>
      </Card>

      {user && (
        <Card className="glass-effect border-white/20">
          <CardHeader>
            <CardTitle>Друзья</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {others.map(o => {
                const friend = isFriend(o.id)
                return (
                  <div key={o.id} className="flex items-center gap-2 border rounded-xl px-2 py-1">
                    <span className="text-sm">{o.nickname}</span>
                    {friend ? (
                      <Button size="sm" variant="outline" onClick={() => removeFriend(o.id)}>Удалить</Button>
                    ) : (
                      <Button size="sm" onClick={() => addFriend(o.id)}>Добавить</Button>
                    )}
                  </div>
                )
              })}
              {others.length === 0 && <div className="text-muted-foreground text-sm">Нет других пользователей. Зарегистрируйте еще один профиль ниже.</div>}
            </div>
          </CardContent>
        </Card>
      )}

      {user && (
        <Card className="glass-effect border-white/20">
          <CardHeader>
            <CardTitle>Группы</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-center">
              <Label className="sm:text-right">Название группы</Label>
              <Input value={groupName} onChange={(e) => setGroupName(e.target.value)} className="sm:col-span-2 bg-white/50 dark:bg-white/5 border-white/20" />
            </div>
            <div>
              <label className="text-sm font-medium">Участники</label>
              <div className="flex flex-wrap gap-2 mt-1">
                {user.friends.map(fid => {
                  const fr = users.find(u => u.id === fid)
                  if (!fr) return null
                  const active = groupMembers.includes(fid)
                  return (
                    <Button key={fid} size="sm" variant={active ? 'default' : 'outline'} onClick={() => setGroupMembers(prev => active ? prev.filter(id => id !== fid) : [...prev, fid])}>
                      {fr.nickname}
                    </Button>
                  )
                })}
              </div>
            </div>
            <div className="flex gap-2 justify-end">
              <Button onClick={createGroupLocal}>Создать группу</Button>
            </div>
            <div className="space-y-2">
              {(user.groups||[]).length === 0 && <div className="text-sm text-muted-foreground">Группы не соз��аны</div>}
              {(user.groups||[]).map(g => (
                <div key={g.id} className="p-2 border rounded-xl border-white/10">
                  <div className="font-medium">{g.name}</div>
                  <div className="text-sm text-muted-foreground">Участники: {g.memberIds.map(mid => users.find(u => u.id === mid)?.nickname || '—').join(', ')}</div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {!user && (
        <Card className="glass-effect border-white/20">
          <CardHeader>
            <CardTitle>Быстрая регистрация/вход (локально)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-center">
              <Label className="sm:text-right">Существующие пользователи</Label>
              <Select value={selectedUserId} onValueChange={setSelectedUserId}>
                <SelectTrigger className="sm:col-span-2 bg-white/50 dark:bg-white/5 border-white/20">
                  <SelectValue placeholder="Выбрать пользователя" />
                </SelectTrigger>
                <SelectContent>
                  {users.map(u => (
                    <SelectItem key={u.id} value={u.id}>{u.nickname}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex gap-2">
              <Button onClick={quickLogin}>Войти</Button>
              <Button variant="outline" onClick={quickRegister}>Зарегистрировать с указанными данными</Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
