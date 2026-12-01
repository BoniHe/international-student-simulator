import { describe, expect, it } from 'vitest'
import { isSocialMilestone, journalHighlights, type RunDecision } from '../game/runJournal'
import {
  ENDINGS,
  TOTAL_SCORE,
  calculateScore,
  resolveEnding,
} from './endingResult'

describe('resolveEnding', () => {
  it('picks GPA: 4.0, Hairline: 0.4 when intelligence is high but health is low', () => {
    const ending = resolveEnding({ intelligence: 9, health: 3, wealth: 6 })
    expect(ending.id).toBe('gpa-4-hairline-04')
    expect(ending.theme).toBe('bad')
  })

  it('picks Speedrun to Early Retirement when any attribute hits zero', () => {
    const ending = resolveEnding({ intelligence: 5, health: 0, wealth: 5 })
    expect(ending.id).toBe('speedrun-early-retirement')
  })

  it('picks The Model Minority Myth: Real Version when every attribute is strong', () => {
    const ending = resolveEnding({ intelligence: 9, health: 9, wealth: 9 })
    expect(ending.id).toBe('model-minority-real-version')
    expect(ending.rank).toBe('S')
  })

  it('picks Library’s Resident Landlord for dominant intelligence', () => {
    const ending = resolveEnding({ intelligence: 9, health: 6, wealth: 5 })
    expect(ending.id).toBe('library-resident-landlord')
  })

  it('picks Part-time Tycoon for dominant wealth', () => {
    const ending = resolveEnding({ intelligence: 3, health: 7, wealth: 9 })
    expect(ending.id).toBe('part-time-tycoon')
  })

  it('picks The Main Character of Every Party for dominant health', () => {
    const ending = resolveEnding({ intelligence: 5, health: 9, wealth: 4 })
    expect(ending.id).toBe('main-character-party')
  })

  it('falls back to I Showed Up, I Survived for balanced average values', () => {
    const ending = resolveEnding({ intelligence: 6, health: 6, wealth: 6 })
    expect(ending.id).toBe('showed-up-survived')
  })

  it('clamps out-of-range values before evaluating predicates', () => {
    const ending = resolveEnding({ intelligence: 200, health: 200, wealth: 200 })
    expect(ending.id).toBe('model-minority-real-version')
  })

  it('treats negative or NaN values as zero (Speedrun to Early Retirement)', () => {
    const ending = resolveEnding({ intelligence: -10, health: NaN, wealth: -5 })
    expect(ending.id).toBe('speedrun-early-retirement')
  })

  it('returns a non-empty ending list', () => {
    expect(ENDINGS.length).toBeGreaterThanOrEqual(4)
  })

  it('always returns an ending (final entry is a catch-all)', () => {
    expect(resolveEnding({ intelligence: 5, health: 5, wealth: 5 })).toBeDefined()
  })
})

describe('decisions in new run endings', () => {
  const healthy = { intelligence: 5, health: 9, wealth: 5 }
  function socialChoice(quarter: number, taskId: string, choiceLabel: string): RunDecision {
    return {
      quarter, taskId, choiceLabel, taskTitle: taskId,
      change: { intelligence: 0, health: 1, wealth: 0 },
      kind: 'choice', endsRun: false,
      socialMilestone: isSocialMilestone(taskId, choiceLabel),
    }
  }
  const party = socialChoice(1, 'q1-social-welcome-party', 'Party Socialising')
  const join = socialChoice(1, 'q1-social-join-isa', 'Prioritise Friendship')
  const market = socialChoice(2, 'q2-social-market-day', 'Share Your Culture')
  const stayHome = socialChoice(3, 'q3-social-s2-welcome-party', 'Stay Home and Rest')

  it('requires actually socialising in two different quarters, in addition to health', () => {
    expect(resolveEnding(healthy, []).id).toBe('showed-up-survived')
    expect(resolveEnding(healthy, [party, join, stayHome]).id).toBe('showed-up-survived')
    expect(resolveEnding(healthy, [party, market]).id).toBe('main-character-party')
    expect(resolveEnding({ ...healthy, health: 6 }, [party, market]).id).toBe('showed-up-survived')
  })

  it('surfaces separate social quarters and includes a fatal decision when reviewing a failed run', () => {
    const minor = { ...stayHome, change: { intelligence: 0, health: 0, wealth: 0 } }
    const final = { ...minor, taskId: 'final', endsRun: true }
    expect(journalHighlights([party, join, market, minor], true)).toContain(market)
    expect(journalHighlights([party, join, market, minor, final], false)).toContain(final)
    expect(journalHighlights([party, join, market, minor, final], false)).toHaveLength(3)
  })
})

describe('calculateScore', () => {
  it('averages the three attributes', () => {
    expect(calculateScore({ intelligence: 6, health: 6, wealth: 6 })).toBe(60)
  })

  it('rounds to the nearest integer', () => {
    expect(calculateScore({ intelligence: 7, health: 7, wealth: 8 })).toBe(73)
  })

  it('clamps inputs to 0-10 before averaging', () => {
    expect(calculateScore({ intelligence: 20, health: -5, wealth: 5 })).toBe(50)
  })

  it('respects the 100-point total score scale', () => {
    expect(TOTAL_SCORE).toBe(100)
  })
})
