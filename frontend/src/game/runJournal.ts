import type { AttributeSnapshot } from '../utils/endingResult'

export interface RunDecision {
  quarter: number
  taskId: string
  taskTitle: string
  choiceLabel: string
  change: AttributeSnapshot
  kind: 'story' | 'surprise' | 'choice' | 'ability'
  socialMilestone: boolean
  endsRun: boolean
}

const socialChoices: Readonly<Record<string, readonly string[]>> = {
  'q1-social-connect-classmates': [
    'Cyber Socialising',
    'Share Academic Resources',
    'Build a Job Intel Network',
  ],
  'q1-social-welcome-party': [
    'Party Socialising',
    'Speedrun Socialising',
    'Volunteer at the Event',
  ],
  'q1-social-join-isa': [
    'Join the Student Association',
    'Prioritise Friendship',
    'Run for the Executive Committee',
  ],
  'q2-social-study-group': ['Invite Classmates to Study', 'Run a Paid Revision Session'],
  'q2-social-market-day': ['Share Your Culture', 'Run a Stall With Friends'],
  'q3-social-new-study-group': ['Form a New Course Study Group', 'Gather the Night Owls'],
  'q3-social-s2-welcome-party': [
    'Fully Join the S2 Welcome Party',
    'Show Up, Then Leave Early',
    'Help Organise the Event',
  ],
  'q4-social-future-plans': [
    'Talk About Post-Graduation Plans',
    'Discuss Career Direction',
    'Ask About Job Leads',
  ],
  'q4-social-ask-graduates': ['Attend and Ask Actively', 'Attend a Few Talks'],
}

export function isSocialMilestone(taskId: string, label: string): boolean {
  if (/^q[1-4]-social-help-friend-shop$/.test(taskId)) return label === 'Turn It Into a Hangout'
  return (
    Object.prototype.hasOwnProperty.call(socialChoices, taskId) &&
    socialChoices[taskId].includes(label)
  )
}

export function socialQuarters(decisions: readonly RunDecision[]): number {
  return new Set(
    decisions.filter((decision) => decision.socialMilestone).map((decision) => decision.quarter),
  ).size
}

export function journalHighlights(
  decisions: readonly RunDecision[],
  socialEnding: boolean,
): RunDecision[] {
  const representedQuarters = new Set<number>()
  const ranked = decisions.map((decision, index) => {
    const newSocialQuarter =
      socialEnding && decision.socialMilestone && !representedQuarters.has(decision.quarter)
    if (newSocialQuarter) representedQuarters.add(decision.quarter)

    const impact =
      Math.abs(decision.change.intelligence) +
      Math.abs(decision.change.health) +
      Math.abs(decision.change.wealth)
    const storyWeight = decision.kind === 'story' ? 20 : decision.kind === 'ability' ? 16 : decision.kind === 'surprise' ? 8 : 0
    const weight = (decision.endsRun ? 100 : 0) + (newSocialQuarter ? 40 : 0) + storyWeight + impact
    return { decision, index, weight }
  })

  return ranked
    .sort((a, b) => b.weight - a.weight || a.index - b.index)
    .slice(0, 3)
    .sort((a, b) => a.index - b.index)
    .map(({ decision }) => decision)
}
