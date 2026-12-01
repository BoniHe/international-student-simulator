import type { EventOption } from '../api/events'

type RebalancedChoice = Pick<EventOption, 'label' | 'story' | 'effects'>

function choice(
  label: string,
  story: string,
  intelligence: number,
  health: number,
  wealth: number,
): RebalancedChoice {
  return { label, story, effects: { intelligence, health, wealth } }
}

const updates: Record<string, Record<string, RebalancedChoice>> = {
  'q1-study-course-selection': {
    'Wing It': choice(
      'Build a Three-Day Timetable',
      'You squeeze classes into three days and keep two days free to recover. The compressed schedule makes the hardest course a little tougher to follow.',
      -1,
      2,
      0,
    ),
  },
  'q1-study-canvas-notifications': {
    'Turn On Priority Notifications': choice(
      'Turn On Priority Notifications',
      'You see every important announcement before anyone else. You also see several of them at midnight.',
      2,
      -1,
      0,
    ),
    'Course Notifications Only': choice(
      'Course Notifications Only',
      'You follow class announcements and mute everything else. Your phone is useful again.',
      1,
      0,
      0,
    ),
    'Important Deadlines Only': choice(
      'Important Deadlines Only',
      'You set reminders for due dates and leave the chatter muted. A quieter phone makes it easier to switch off.',
      0,
      1,
      0,
    ),
    'Keep Notifications Off': choice(
      'Keep Notifications Off',
      'You sleep better without alerts, but a change to the reading list slips past you.',
      -1,
      2,
      0,
    ),
  },
  'q2-study-final-exams': {
    'Last-Minute Review': choice(
      'Sleep First, Review the Essentials',
      'You get a full night of sleep and review the essentials over breakfast. You feel human again, though a few topics never make it onto your revision list.',
      -1,
      2,
      0,
    ),
  },
  'q3-study-import-calendar': {
    'Sync Scholarship Dates Only': choice(
      'Sync Scholarship Dates Only',
      'Having the funding deadlines on your calendar gives you enough time to claim a small grant.',
      0,
      0,
      1,
    ),
    'Just Have a Look': choice(
      'Block Out Extra Work Shifts',
      'You reserve the open days for extra shifts. It helps with rent, but there is less room in your week to catch up on classwork.',
      -1,
      0,
      2,
    ),
  },
  'q4-study-graduation-requirements': {
    'Check Nothing': choice(
      'Request an Urgent Transcript',
      'You pay for expedited processing. The official transcript helps you catch a missing credit before the deadline.',
      2,
      0,
      -1,
    ),
  },
}

export function rebalanceChoice<T extends Pick<EventOption, 'label' | 'story' | 'effects'>>(
  taskId: string | undefined,
  option: T,
): T {
  if (!taskId || !Object.prototype.hasOwnProperty.call(updates, taskId)) return option
  const replacements = updates[taskId]
  const replacement = Object.prototype.hasOwnProperty.call(replacements, option.label)
    ? replacements[option.label]
    : undefined
  return replacement ? { ...option, ...replacement } : option
}
