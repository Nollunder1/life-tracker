import React, { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { v4 as uuidv4 } from 'uuid'

export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6 // 0 - Sunday (как в JS Date)

export interface TimeRange {
  start: string // HH:mm
  end: string   // HH:mm
}

export interface WeeklyBlock {
  days: Weekday[]
  time: TimeRange
}

export interface UserSchedule {
  work: WeeklyBlock | null
  study: WeeklyBlock | null
  sleep: TimeRange // ежедневно
}

export interface Group {
  id: string
  name: string
  memberIds: string[]
}

export interface UserProfile {
  id: string
  nickname: string
  avatarDataUrl?: string
  schedule: UserSchedule
  friends: string[]
  groups: Group[]
}

export type InvitationStatus = 'pending' | 'accepted' | 'declined'

export interface Invitation {
  id: string
  fromUserId: string
  recipientIds: string[]
  groupId?: string
  dateISO: string // yyyy-MM-dd
  start: string   // HH:mm
  durationMin: number
  place?: string
  description?: string
  link?: string
  statusByUser: Record<string, InvitationStatus>
  viewedBy: Record<string, boolean>
  createdAt: string
}

export interface MeetingSlot {
  id: string
  dateISO: string
  start: string
  durationMin: number
  title: string
  importance?: 'normal' | 'important'
}

// Storage helpers
const USERS_KEY = 'users'
const CURRENT_USER_KEY = 'currentUserId'
const INVITATIONS_KEY = 'invitations' // глобальный список с recipientIds
const MEETINGS_KEY_PREFIX = 'meetings:' // per userId

function loadUsers(): UserProfile[] {
  try {
    const raw = localStorage.getItem(USERS_KEY)
    return raw ? JSON.parse(raw) : []
  } catch { return [] }
}

function saveUsers(users: UserProfile[]) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users))
}

function loadInvitations(): Invitation[] {
  try {
    const raw = localStorage.getItem(INVITATIONS_KEY)
    return raw ? JSON.parse(raw) : []
  } catch { return [] }
}

function saveInvitations(invs: Invitation[]) {
  localStorage.setItem(INVITATIONS_KEY, JSON.stringify(invs))
}

function loadMeetings(userId: string): MeetingSlot[] {
  try {
    const raw = localStorage.getItem(MEETINGS_KEY_PREFIX + userId)
    return raw ? JSON.parse(raw) : []
  } catch { return [] }
}

function saveMeetings(userId: string, list: MeetingSlot[]) {
  localStorage.setItem(MEETINGS_KEY_PREFIX + userId, JSON.stringify(list))
}

interface AuthContextValue {
  user: UserProfile | null
  users: UserProfile[]
  invitations: Invitation[]
  meetings: MeetingSlot[]
  register: (data: {
    nickname: string
    avatarDataUrl?: string
    schedule: UserSchedule
  }) => UserProfile
  login: (userId: string) => void
  logout: () => void
  updateProfile: (patch: Partial<Pick<UserProfile, 'nickname' | 'avatarDataUrl' | 'schedule' | 'friends' | 'groups'>>) => void
  addFriend: (friendId: string) => void
  createGroup: (name: string, memberIds: string[]) => Group | null
  sendInvitation: (payload: Omit<Invitation, 'id' | 'statusByUser' | 'viewedBy' | 'createdAt' | 'fromUserId'>) => Invitation | null
  setInvitationViewed: (invitationId: string) => void
  respondInvitation: (invitationId: string, action: 'accepted' | 'declined') => void
  setMeetings: (list: MeetingSlot[]) => void
  refresh: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [users, setUsers] = useState<UserProfile[]>(() => loadUsers())
  const [currentUserId, setCurrentUserId] = useState<string | null>(() => localStorage.getItem(CURRENT_USER_KEY))
  const [invitations, setInvitations] = useState<Invitation[]>(() => loadInvitations())
  const user = useMemo(() => users.find(u => u.id === currentUserId) || null, [users, currentUserId])
  const [meetings, setMeetingsState] = useState<MeetingSlot[]>(() => currentUserId ? loadMeetings(currentUserId) : [])

  useEffect(() => {
    saveUsers(users)
  }, [users])

  useEffect(() => {
    saveInvitations(invitations)
  }, [invitations])

  useEffect(() => {
    if (currentUserId) {
      localStorage.setItem(CURRENT_USER_KEY, currentUserId)
      setMeetingsState(loadMeetings(currentUserId))
    }
  }, [currentUserId])

  useEffect(() => {
    if (user) saveMeetings(user.id, meetings)
  }, [meetings, user])

  const register: AuthContextValue['register'] = ({ nickname, avatarDataUrl, schedule }) => {
    const id = uuidv4()
    const profile: UserProfile = {
      id,
      nickname,
      avatarDataUrl,
      schedule,
      friends: [],
      groups: []
    }
    setUsers(prev => [...prev, profile])
    setCurrentUserId(id)
    return profile
  }

  const login: AuthContextValue['login'] = (userId) => {
    setCurrentUserId(userId)
  }

  const logout: AuthContextValue['logout'] = () => {
    setCurrentUserId(null)
    localStorage.removeItem(CURRENT_USER_KEY)
  }

  const updateProfile: AuthContextValue['updateProfile'] = (patch) => {
    if (!user) return
    setUsers(prev => prev.map(u => u.id === user.id ? { ...u, ...patch } as UserProfile : u))
  }

  const addFriend: AuthContextValue['addFriend'] = (friendId) => {
    if (!user) return
    if (friendId === user.id) return
    setUsers(prev => prev.map(u => {
      if (u.id === user.id) {
        return { ...u, friends: u.friends.includes(friendId) ? u.friends : [...u.friends, friendId] }
      }
      return u
    }))
  }

  const createGroup: AuthContextValue['createGroup'] = (name, memberIds) => {
    if (!user) return null
    const group: Group = { id: uuidv4(), name, memberIds: Array.from(new Set([user.id, ...memberIds])) }
    setUsers(prev => prev.map(u => u.id === user.id ? { ...u, groups: [...u.groups, group] } : u))
    return group
  }

  const sendInvitation: AuthContextValue['sendInvitation'] = (payload) => {
    if (!user) return null
    const inv: Invitation = {
      id: uuidv4(),
      fromUserId: user.id,
      recipientIds: payload.recipientIds,
      groupId: payload.groupId,
      dateISO: payload.dateISO,
      start: payload.start,
      durationMin: payload.durationMin,
      place: payload.place,
      description: payload.description,
      link: payload.link,
      statusByUser: Object.fromEntries(payload.recipientIds.map(rid => [rid, 'pending'])) as Record<string, InvitationStatus>,
      viewedBy: {},
      createdAt: new Date().toISOString()
    }
    setInvitations(prev => [inv, ...prev])
    return inv
  }

  const setInvitationViewed: AuthContextValue['setInvitationViewed'] = (invitationId) => {
    if (!user) return
    setInvitations(prev => prev.map(i => i.id === invitationId ? { ...i, viewedBy: { ...i.viewedBy, [user.id]: true } } : i))
  }

  const respondInvitation: AuthContextValue['respondInvitation'] = (invitationId, action) => {
    if (!user) return
    setInvitations(prev => prev.map(i => {
      if (i.id !== invitationId) return i
      const updated = { ...i, statusByUser: { ...i.statusByUser, [user.id]: action } }
      // при принятии создаем встречу в календаре пользователя
      if (action === 'accepted') {
        const title = i.description?.trim() ? i.description! : 'Встреча'
        const slot: MeetingSlot = {
          id: 'invite:' + i.id,
          dateISO: i.dateISO,
          start: i.start,
          durationMin: i.durationMin,
          title,
        }
        const current = loadMeetings(user.id)
        const exists = current.some(m => m.id === slot.id)
        if (!exists) {
          const next = [...current, slot]
          saveMeetings(user.id, next)
          if (user.id === currentUserId) setMeetingsState(next)
        }
      }
      return updated
    }))
  }

  const setMeetings: AuthContextValue['setMeetings'] = (list) => {
    if (!user) return
    setMeetingsState(list)
  }

  const refresh = () => {
    setUsers(loadUsers())
    setInvitations(loadInvitations())
    const cid = localStorage.getItem(CURRENT_USER_KEY)
    setCurrentUserId(cid)
    if (cid) setMeetingsState(loadMeetings(cid))
  }

  const value: AuthContextValue = {
    user,
    users,
    invitations,
    meetings,
    register,
    login,
    logout,
    updateProfile,
    addFriend,
    createGroup,
    sendInvitation,
    setInvitationViewed,
    respondInvitation,
    setMeetings,
    refresh,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
