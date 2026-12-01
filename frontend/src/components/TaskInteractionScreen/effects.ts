import type { AttributeKey } from './types'
import { attributeLabels } from './constants'
import { translate as t } from '../../i18n/locale'

export type TaskStats = Record<AttributeKey, number>

const keys: readonly AttributeKey[] = ['intelligence', 'health', 'money']

export function clampStat(value: number) {
  return Math.max(0, Math.min(10, value))
}

export function applyTaskEffects(stats: TaskStats, effects: TaskStats): TaskStats {
  return {
    intelligence: clampStat(stats.intelligence + effects.intelligence),
    health: clampStat(stats.health + effects.health),
    money: clampStat(stats.money + effects.money),
  }
}

export function statChange(before: TaskStats, after: TaskStats): TaskStats {
  return {
    intelligence: after.intelligence - before.intelligence,
    health: after.health - before.health,
    money: after.money - before.money,
  }
}

export function statsAtZero(stats: TaskStats): boolean {
  return keys.some((key) => stats[key] === 0)
}

export function describeEffects(change: TaskStats) {
  const labels = keys.flatMap((key) => {
    const amount = change[key]
    return amount === 0 ? [] : [`${t(attributeLabels[key])} ${amount > 0 ? '+' : ''}${amount}`]
  })
  return labels.join(' · ') || t('No attribute change')
}
