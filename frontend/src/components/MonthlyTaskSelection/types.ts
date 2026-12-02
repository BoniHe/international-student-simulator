import type { EventFromAPI, EventOption } from '../../api/events'
import { TASK_ICONS } from './images'

function pickIcon(category: string, key: string): string {
  const pool =
    category === 'study'
      ? TASK_ICONS.study
      : category === 'social'
        ? TASK_ICONS.social
        : TASK_ICONS.play
  const hash = key.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0)
  return pool[hash % pool.length]
}

export type Category = 'Study' | 'Entertainment' | 'Social' | 'Random'

export interface Task {
  id: string
  category: Category
  name: string
  illustration: string
  storyTask?: boolean
  description?: string
  options?: EventOption[]
  achievementKey?: string | null
}

export const MAX_PLAYER_SELECTIONS = 4

export const QUARTER_INFO = {
  number: 1,
  theme: 'Orientation & Settling In',
  month: 1,
  monthsUntilGraduation: 11,
}

export const BASE_STATS = { intelligence: 55, health: 60, wealth: 50 }

export const CATEGORIES: Category[] = ['Entertainment', 'Study', 'Social']

const CATEGORY_MAP: Record<string, Category> = {
  study: 'Study',
  entertainment: 'Entertainment',
  social: 'Social',
  random: 'Random',
}

export function mapEventToTask(event: EventFromAPI): Task {
  return {
    id: event.eventKey,
    category: CATEGORY_MAP[event.category] ?? 'Study',
    name: event.title,
    illustration: pickIcon(event.category, event.eventKey),
    description: event.description,
    options: event.options,
    achievementKey: event.achievementKey,
  }
}

// Fallback static tasks used before API response arrives
export const TASKS: Task[] = [
  {
    id: 'q1-study-campus-orientation',
    category: 'Study',
    name: 'Campus Orientation Tour',
    illustration: pickIcon('study', 'q1-study-campus-orientation'),
  },
  {
    id: 'q1-study-first-week-plan',
    category: 'Study',
    name: 'First Week Study Plan',
    illustration: pickIcon('study', 'q1-study-first-week-plan'),
  },
  {
    id: 'q1-study-library-card',
    category: 'Study',
    name: 'Library Card Setup',
    illustration: pickIcon('study', 'q1-study-library-card'),
  },
  {
    id: 'q1-entertainment-explore-city',
    category: 'Entertainment',
    name: 'Explore the City',
    illustration: pickIcon('entertainment', 'q1-entertainment-explore-city'),
  },
  {
    id: 'q1-entertainment-cooking-challenge',
    category: 'Entertainment',
    name: 'Cooking Starter Challenge',
    illustration: pickIcon('entertainment', 'q1-entertainment-cooking-challenge'),
  },
  {
    id: 'q1-entertainment-room-decoration',
    category: 'Entertainment',
    name: 'Room Decoration',
    illustration: pickIcon('entertainment', 'q1-entertainment-room-decoration'),
  },
  {
    id: 'q1-social-orientation-party',
    category: 'Social',
    name: 'Orientation Party',
    illustration: pickIcon('social', 'q1-social-orientation-party'),
  },
  {
    id: 'q1-social-campus-club',
    category: 'Social',
    name: 'Join a Campus Club',
    illustration: pickIcon('social', 'q1-social-campus-club'),
  },
  {
    id: 'q1-social-flatmate-introduction',
    category: 'Social',
    name: 'Flatmate Introduction',
    illustration: pickIcon('social', 'q1-social-flatmate-introduction'),
  },
]

export { getAttributeLevel as getLevel } from '../../utils/level'

const focusLabels = {
  intelligence: 'Study focus',
  health: 'Health focus',
  wealth: 'Wealth focus',
} as const

export function getTaskFocus(task: Task): string | undefined {
  const scores = { intelligence: 0, health: 0, wealth: 0 }
  for (const option of task.options ?? []) {
    for (const stat of Object.keys(scores) as (keyof typeof scores)[]) {
      scores[stat] += Math.max(0, option.effects[stat])
    }
  }
  const [first, second] = (Object.keys(scores) as (keyof typeof scores)[]).sort(
    (a, b) => scores[b] - scores[a],
  )
  return scores[first] > scores[second] ? focusLabels[first] : undefined
}
