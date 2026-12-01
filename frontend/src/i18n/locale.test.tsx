import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useState } from 'react'
import { LanguageSwitch, LocalizedImage, setLanguage, translate, useLanguage } from './locale'
import { DeviceShell } from '../mobile/layout'
import { TaskChoicePanel } from '../components/TaskInteractionScreen/TaskChoicePanel'

function Counter() {
  useLanguage()
  const [count, setCount] = useState(0)
  return (
    <button onClick={() => setCount((n) => n + 1)}>
      {translate('Selected')} {count}
    </button>
  )
}
afterEach(() => {
  cleanup()
  setLanguage('en')
  vi.restoreAllMocks()
})

describe('display-only localization', () => {
  it('switches live without resetting game component state and persists preference', () => {
    render(
      <>
        <LanguageSwitch />
        <Counter />
      </>,
    )
    fireEvent.click(screen.getByText('Selected 0'))
    fireEvent.click(screen.getByText('中文'))
    expect(screen.getByText('已选择 1')).toBeInTheDocument()
    expect(localStorage.getItem('student-simulator-language')).toBe('zh')
    fireEvent.click(screen.getByText('EN'))
    expect(screen.getByText('Selected 1')).toBeInTheDocument()
  })
  it('translates image labels as visible text but preserves illustration assets', () => {
    render(
      <>
        <LanguageSwitch />
        <LocalizedImage src="start.png" alt="Start Game" />
        <LocalizedImage src="hero.png" alt="Academic Achiever" />
      </>,
    )
    fireEvent.click(screen.getByText('中文'))
    expect(screen.getByText('开始游戏').tagName).toBe('SPAN')
    expect(screen.getByAltText('学霸')).toHaveAttribute('src', 'hero.png')
  })
  it('leaves canonical IDs, numeric effects and unknown future content untouched', () => {
    setLanguage('zh')
    const source = { eventKey: 'q1-study-course-selection', effects: { health: 1 } }
    expect(translate(source)).toBe(source)
    expect(translate('q1-study-course-selection')).toBe(source.eventKey)
    expect(translate('A new event from a later update')).toBe('A new event from a later update')
    expect(translate('Quarter 3')).toBe('第 3 季度')
  })
  it('keeps choices canonical while rendering translated task copy', () => {
    setLanguage('zh')
    const option = {
      id: 'one',
      text: 'Choose Morning Classes',
      resultText: '',
      effects: { intelligence: 0, health: 1, money: 0 },
    }
    const choose = vi.fn()
    render(
      <TaskChoicePanel
        currentTask={{
          taskId: 'test',
          title: 'Course Selection',
          description:
            'A new semester begins, and it is time to choose your courses. You decide to...',
          category: 'Study',
          image: '',
          options: [option],
        }}
        taskIndex={0}
        totalTasks={1}
        selectedOption={null}
        isLastTask
        onChoice={choose}
        onNext={() => {}}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: '选择早课' }))
    expect(choose).toHaveBeenCalledWith(option)
    expect(screen.getByText('选课')).toBeInTheDocument()
  })
  it('continues switching when persistent storage is unavailable', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw Error('blocked')
    })
    expect(() => setLanguage('zh')).not.toThrow()
    expect(translate('Start Game')).toBe('开始游戏')
  })
  it('shows rotation guidance without remounting the game', () => {
    let matches = true
    let listener = () => {}
    vi.stubGlobal('matchMedia', () => ({
      get matches() {
        return matches
      },
      addEventListener: (_: string, cb: () => void) => {
        listener = cb
      },
      removeEventListener: vi.fn(),
    }))
    render(
      <DeviceShell>
        <Counter />
      </DeviceShell>,
    )
    expect(screen.getByRole('status')).toHaveTextContent('Turn your phone')
    expect(screen.getByText('Selected 0').closest('.game-surface')).toHaveAttribute('inert')
    act(() => {
      matches = false
      listener()
    })
    fireEvent.click(screen.getByText('Selected 0'))
    act(() => {
      matches = true
      listener()
    })
    act(() => {
      matches = false
      listener()
    })
    expect(screen.getByText('Selected 1')).toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    vi.unstubAllGlobals()
  })
})
