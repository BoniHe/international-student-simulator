import { attributeLabels, taskLibrary } from './constants'
import { campusChoiceId, getInteractiveRandomEvent } from '../../game/campusStory'
import { rebalanceChoice } from '../../game/choiceBalance'
import type { AttributeLevel, RouteTask, TaskInteractionContent } from './types'

export { clampStat } from './effects'

export function getLevel(value: number): AttributeLevel {
  if (value <= 34) return 'bad'
  if (value <= 69) return 'average'
  if (value <= 89) return 'good'
  return 'excellent'
}

export function levelText(value: number) {
  const level = getLevel(value)
  if (level === 'bad') return 'Poor'
  if (level === 'average') return 'Average'
  if (level === 'good') return 'Good'
  return 'Excellent'
}

export function formatEffect(value: number) {
  return value > 0 ? `+${value}` : `${value}`
}

export function effectClass(value: number) {
  if (value > 0) return 'text-[#567b2c]'
  if (value < 0) return 'text-[#a24738]'
  return 'text-[#7b654b]'
}

function getVisualTask(task: RouteTask, index: number) {
  const keyText = `${task.id ?? ''} ${task.name ?? ''}`.toLowerCase()
  if (/(travel|trip|city|explore|campus|grocery)/.test(keyText)) return taskLibrary[3]
  if (/(party|club|flatmate|dinner|classmate|social)/.test(keyText)) return taskLibrary[1]
  if (/(study|library|revision|assignment|office|exam|midterm|plan)/.test(keyText)) {
    return taskLibrary[0]
  }

  const category = task.category?.toLowerCase()
  if (category === 'study') return taskLibrary[0]
  if (category === 'social') return taskLibrary[1]
  if (category === 'entertainment') return taskLibrary[2]

  return taskLibrary[index % taskLibrary.length]
}

export function taskRequiresChoice(task: TaskInteractionContent): boolean {
  return !task.isRandomEvent || task.interactiveRandom === true
}

const TASK_CATEGORIES = ['Study', 'Social', 'Entertainment', 'Travel'] as const

export function taskFromRouteTask(
  task: RouteTask,
  index: number,
  isRandomEvent = false,
): TaskInteractionContent {
  const idMatch = taskLibrary.find((item) => item.taskId === task.id || item.title === task.name)
  const visualTask = idMatch ?? getVisualTask(task, index)

  const isRandom = isRandomEvent || !!task.isRandomEvent || task.category?.toLowerCase() === 'random'

  const interactiveEvent = isRandom ? getInteractiveRandomEvent(task.id) : undefined
  const category = TASK_CATEGORIES.find((item) => item.toLowerCase() === task.category?.toLowerCase())
  const base = {
    ...visualTask,
    taskId: task.id ?? visualTask.taskId,
    title: task.name ?? visualTask.title,
    description: task.description ?? visualTask.description,
    isRandomEvent: isRandom,
    storyTask: task.storyTask,
    category: isRandom ? 'Random' as const : category ?? visualTask.category,
  }

  const options = interactiveEvent?.options ?? task.options
  if (options?.length) {
    if (isRandom && !interactiveEvent) {
      const picked = options[Math.floor(Math.random() * options.length)]
      return {
        ...base,
        options: [],
        autoEffects: {
          intelligence: picked.effects.intelligence,
          health: picked.effects.health,
          money: picked.effects.wealth,
        },
        ...(picked.achievementKey ? { achievementKey: picked.achievementKey } : {}),
      }
    }
    return {
      ...base,
      description: interactiveEvent?.description ?? base.description,
      interactiveRandom: interactiveEvent !== undefined,
      options: options.map((original, index) => {
        const opt = rebalanceChoice(task.id, original)
        return {
          id: opt.id ?? campusChoiceId(task.id, original.label) ?? `option-${index}`,
          text: opt.label,
          resultText: opt.story,
          effects: {
            intelligence: opt.effects.intelligence,
            health: opt.effects.health,
            money: opt.effects.wealth,
          },
          achievementKey: opt.achievementKey ?? null,
        }
      }),
    }
  }

  if (task.participateEffects && task.skipEffects) {
    return {
      ...base,
      options: [
        {
          id: 'participate',
          text: 'Participate',
          resultText: task.participateStory ?? visualTask.options[0]?.resultText ?? '',
          effects: {
            intelligence: task.participateEffects.intelligence,
            health: task.participateEffects.health,
            money: task.participateEffects.wealth,
          },
        },
        {
          id: 'skip',
          text: 'Skip',
          resultText: task.skipStory ?? visualTask.options[1]?.resultText ?? '',
          effects: {
            intelligence: task.skipEffects.intelligence,
            health: task.skipEffects.health,
            money: task.skipEffects.wealth,
          },
        },
      ],
    }
  }

  return base
}

export { attributeLabels }
