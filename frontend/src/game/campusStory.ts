import type { EventOption } from '../api/events'
import type { Task } from '../components/MonthlyTaskSelection/types'
import { TASK_ICONS } from '../components/MonthlyTaskSelection/images'

export type CampusStory = 'none' | 'club-member' | 'project-complete' | 'recommendation'

const CLUB = 'q1-study-join-academic-club'
const PROJECT = 'q2-story-club-project'
const LETTER = 'q4-story-club-recommendation'

type StoryOption = EventOption & { id: string }

function option(
  id: string,
  label: string,
  story: string,
  effects: EventOption['effects'],
  achievementKey: string | null = null,
): StoryOption {
  return { id, label, story, effects, achievementKey }
}

const project: Task = {
  id: PROJECT,
  category: 'Study',
  name: 'A Message from the Club',
  description:
    'The club remembers you from orientation. Their faculty mentor needs help with a small research project. Taking it on uses one of your three tasks this quarter.',
  illustration: TASK_ICONS.study[2],
  storyTask: true,
  options: [
    option(
      'lead',
      'Lead the Project',
      'You organise the team and deliver the project. The late nights catch up with you, but your mentor remembers who kept the team together.',
      { intelligence: 3, health: -2, wealth: 0 },
    ),
    option(
      'share',
      'Share the Work',
      'You agree to a smaller role and share the credit. Your mentor sees how well you worked with the team.',
      { intelligence: 1, health: 1, wealth: 0 },
    ),
  ],
}

const letter: Task = {
  id: LETTER,
  category: 'Study',
  name: 'A Letter Before Graduation',
  description:
    'Your project mentor offers to write a recommendation. You could spend the week revising your application together, or send a thank-you and use the time to rest.',
  illustration: TASK_ICONS.study[4],
  storyTask: true,
  options: [
    option(
      'ask-for-letter',
      'Ask for the Recommendation',
      'You finish the application late on Friday. The mentor signs the letter and points out how far you have come since that first club meeting.',
      { intelligence: 3, health: -1, wealth: 0 },
    ),
    option(
      'thank-mentor',
      'Thank Your Mentor and Take a Break',
      'You send a thank-you and take a quiet weekend. The project is still yours to be proud of, even without a letter.',
      { intelligence: 0, health: 2, wealth: 0 },
    ),
  ],
}

export function availableCampusTask(quarter: number, story: CampusStory): Task | undefined {
  if (quarter === 2 && story === 'club-member') return project
  if (quarter === 4 && story === 'project-complete') return letter
}

export function campusChoiceId(taskId: string | undefined, label: string): string | undefined {
  // The original API options have English labels but no stable option IDs.
  if (taskId !== CLUB) return
  if (label === 'Join Actively') return 'join-club'
  if (label === 'Go for Leadership') return 'lead-club'
}

export function advanceCampusStory(
  story: CampusStory,
  taskId: string,
  choiceId: string,
): CampusStory {
  if (
    story === 'none' &&
    taskId === CLUB &&
    (choiceId === 'join-club' || choiceId === 'lead-club')
  ) {
    return 'club-member'
  }
  if (
    story === 'club-member' &&
    taskId === PROJECT &&
    (choiceId === 'lead' || choiceId === 'share')
  ) {
    return 'project-complete'
  }
  if (story === 'project-complete' && taskId === LETTER && choiceId === 'ask-for-letter') {
    return 'recommendation'
  }
  return story
}

const interactiveRandomEvents: Record<string, { description: string; options: StoryOption[] }> = {
  'q1-random-lost-bank-card': {
    description:
      'Your bank card is gone. You freeze it before anyone can use it. With groceries still to buy, you decide how to get through the next few days.',
    options: [
      option(
        'replace-now',
        'Pay for an Express Replacement',
        'The new card arrives quickly. You pay the fee and get on with your week.',
        { intelligence: 0, health: 0, wealth: -2 },
      ),
      option(
        'ask-flatmate',
        'Ask Your Flatmate to Cover Groceries',
        'Your flatmate covers the shop while you wait for a free replacement. The awkward conversation and extra errands leave you tired.',
        { intelligence: 0, health: -1, wealth: 0 },
      ),
    ],
  },
  'q2-random-auto-renewal': {
    description:
      'Your free trial quietly turns into a paid subscription. The app is useful for revision, but the charge was not in your budget.',
    options: [
      option(
        'keep-plan',
        'Keep the Premium Plan',
        'You put the subscription to use and get ahead on revision. The unexpected charge is still a headache.',
        { intelligence: 2, health: -1, wealth: -2 },
        'its-fine-i-still-have-money',
      ),
      option(
        'request-refund',
        'Cancel and Request a Refund',
        'Support refunds the charge. You keep your money but lose time rebuilding your notes without the paid tools.',
        { intelligence: -1, health: 0, wealth: 0 },
      ),
    ],
  },
}

export function getInteractiveRandomEvent(taskId: string | undefined) {
  if (taskId && Object.prototype.hasOwnProperty.call(interactiveRandomEvents, taskId)) {
    return interactiveRandomEvents[taskId]
  }
}
