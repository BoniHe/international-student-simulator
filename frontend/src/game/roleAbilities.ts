import {
  applyTaskEffects,
  statChange,
  statsAtZero,
  type TaskStats,
} from '../components/TaskInteractionScreen/effects'

export interface RoleAbility {
  title: string
  description: string
  effects: (current: TaskStats) => TaskStats
}

function fixed(effect: TaskStats) {
  return () => effect
}

const roleAbilities = {
  'academic-achiever': {
    title: 'Borrow the Annotated Notes',
    description:
      'Borrow annotated notes and skip a late study session. Gain up to 2 Intelligence and 1 Health.',
    effects: fixed({ intelligence: 2, health: 1, money: 0 }),
  },
  'rich-kid': {
    title: 'Call Home for Backup',
    description: 'Ask your family for emergency help. Gain up to 3 Wealth.',
    effects: fixed({ intelligence: 0, health: 0, money: 3 }),
  },
  'fitness-enthusiast': {
    title: 'Take a Recovery Day',
    description: 'Clear your schedule for food, sleep, and light exercise. Gain up to 3 Health.',
    effects: fixed({ intelligence: 0, health: 3, money: 0 }),
  },
  'ordinary-student': {
    title: 'Ask the Mutual Aid Group',
    description:
      'Gain up to 2 in your lowest attribute. Ties favour Health, then Wealth, then Intelligence.',
    effects: ({ intelligence, health, money }) =>
      health <= money && health <= intelligence
        ? { intelligence: 0, health: 2, money: 0 }
        : money <= intelligence
          ? { intelligence: 0, health: 0, money: 2 }
          : { intelligence: 2, health: 0, money: 0 },
  },
  'hard-core-worker': {
    title: 'Cover an Extra Shift',
    description: 'Gain up to 3 Wealth at the cost of 1 Health.',
    effects: fixed({ intelligence: 0, health: -1, money: 3 }),
  },
  'heavenly-dragon': {
    title: 'Book a Quiet Weekend',
    description: 'Spend 1 Wealth to get away and regain up to 2 Health.',
    effects: fixed({ intelligence: 0, health: 2, money: -1 }),
  },
} satisfies Record<string, RoleAbility>

export function getRoleAbility(id: string | undefined): RoleAbility | undefined {
  if (id && Object.prototype.hasOwnProperty.call(roleAbilities, id)) {
    return roleAbilities[id as keyof typeof roleAbilities]
  }
}

export function previewRoleAbility(ability: RoleAbility, current: TaskStats) {
  const projected = applyTaskEffects(current, ability.effects(current))
  const change = statChange(current, projected)
  const error = statsAtZero(projected)
    ? 'Using this ability would reduce an attribute to zero.'
    : Object.values(change).some((value) => value > 0)
      ? null
      : 'There is no room for this bonus right now.'
  return { projected, change, error }
}
