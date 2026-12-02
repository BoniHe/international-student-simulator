import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { Character, CharacterStats } from '../components/CharacterSelectScreen/constants'
import type { Task } from '../components/MonthlyTaskSelection/types'
import { loginSuccess, logout } from './authSlice'
import type { CampusStory } from '../game/campusStory'
import type { RunDecision } from '../game/runJournal'

interface QuarterTasks {
  selectedTasks: Task[]   // Player-chosen tasks in play order
  randomTask: Task | null // 1 system-assigned random task
}

const DEFAULT_STATS: CharacterStats = { intelligence: 5, health: 5, wealth: 5 }
const ACHIEVEMENTS_KEY = 'earned_achievements'
const CHARACTER_KEY = 'selected_character'

interface GameState {
  selectedCharacter: Character | null
  currentStats: CharacterStats
  currentQuarter: number
  campusStory: CampusStory
  runDecisions: RunDecision[]
  roleAbilityUsed: boolean
  quarters: Partial<Record<1 | 2 | 3 | 4, QuarterTasks>>
  earnedAchievements: string[]
}

function readStoredCharacter(): Character | null {
  if (typeof localStorage === 'undefined') return null
  try {
    return JSON.parse(localStorage.getItem(CHARACTER_KEY) ?? 'null') as Character | null
  } catch {
    return null
  }
}

function readStoredAchievements(): string[] {
  try {
    const raw = localStorage.getItem(ACHIEVEMENTS_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) return parsed as string[]
    }
  } catch { /* corrupted */ }
  return []
}

function persistAchievements(keys: string[]) {
  try { localStorage.setItem(ACHIEVEMENTS_KEY, JSON.stringify(keys)) } catch { /* quota */ }
}

const initialState: GameState = {
  selectedCharacter: readStoredCharacter(),
  currentStats: readStoredCharacter()?.stats ?? DEFAULT_STATS,
  currentQuarter: 1,
  campusStory: 'none',
  runDecisions: [],
  roleAbilityUsed: false,
  quarters: {},
  earnedAchievements: readStoredAchievements(),
}

const gameSlice = createSlice({
  name: 'game',
  initialState,
  reducers: {
    selectCharacter(state, action: PayloadAction<Character>) {
      state.selectedCharacter = action.payload
      state.currentStats = action.payload.stats
      try { localStorage.setItem(CHARACTER_KEY, JSON.stringify(action.payload)) } catch { /* quota */ }
    },
    confirmQuarterTasks(
      state,
      action: PayloadAction<{ quarter: 1 | 2 | 3 | 4; selectedTasks: Task[]; randomTask: Task }>
    ) {
      const { quarter, selectedTasks, randomTask } = action.payload
      state.quarters[quarter] = { selectedTasks, randomTask }
    },
    updateStats(state, action: PayloadAction<CharacterStats>) {
      state.currentStats = action.payload
    },
    updateCampusStory(state, action: PayloadAction<CampusStory>) {
      state.campusStory = action.payload
    },
    recordQuarterDecisions(state, action: PayloadAction<{ quarter: number; decisions: RunDecision[] }>) {
      const { quarter, decisions } = action.payload
      const priorAbility = state.runDecisions.find((decision) => decision.quarter === quarter && decision.kind === 'ability')
      const usedThisQuarter = decisions.some((decision) => decision.kind === 'ability')
      state.roleAbilityUsed ||= usedThisQuarter
      const recorded = priorAbility && !usedThisQuarter ? [priorAbility, ...decisions] : decisions
      state.runDecisions = [...state.runDecisions.filter((decision) => decision.quarter !== quarter), ...recorded]
        .sort((a, b) => a.quarter - b.quarter)
    },
    advanceQuarter(state) {
      if (state.currentQuarter < 4) state.currentQuarter++
    },
    setQuarter(state, action: PayloadAction<1 | 2 | 3 | 4>) {
      state.currentQuarter = action.payload
    },
    earnAchievement(state, action: PayloadAction<string>) {
      if (!state.earnedAchievements.includes(action.payload)) {
        state.earnedAchievements.push(action.payload)
        persistAchievements(state.earnedAchievements)
      }
    },
    setInitialAchievements(state, action: PayloadAction<string[]>) {
      state.earnedAchievements = action.payload
      persistAchievements(state.earnedAchievements)
    },
    resetGame(state) {
      state.selectedCharacter = null
      state.currentStats = DEFAULT_STATS
      state.currentQuarter = 1
      state.campusStory = 'none'
      state.runDecisions = []
      state.roleAbilityUsed = false
      state.quarters = {}
      state.earnedAchievements = []
      persistAchievements([])
      try { localStorage.removeItem(CHARACTER_KEY) } catch { /* quota */ }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loginSuccess, (state, action) => {
        state.earnedAchievements = action.payload.achievements ?? []
        persistAchievements(state.earnedAchievements)
      })
      .addCase(logout, (state) => {
        state.earnedAchievements = []
        persistAchievements([])
      })
  },
})

export const {
  selectCharacter,
  confirmQuarterTasks,
  updateStats,
  updateCampusStory,
  recordQuarterDecisions,
  advanceQuarter,
  setQuarter,
  earnAchievement,
  setInitialAchievements,
  resetGame,
} = gameSlice.actions
export default gameSlice.reducer
