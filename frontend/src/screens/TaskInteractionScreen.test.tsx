import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, within, act } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { Provider } from 'react-redux'
import { configureStore } from '@reduxjs/toolkit'
import gameReducer, { confirmQuarterTasks, resetGame, selectCharacter, setQuarter, updateCampusStory, updateStats } from '../slices/gameSlice'
import { availableCampusTask } from '../game/campusStory'
import { characters } from '../components/CharacterSelectScreen/constants'
import { getRoleAbility, previewRoleAbility } from '../game/roleAbilities'
import type { Task } from '../components/MonthlyTaskSelection/types'
import authReducer from '../slices/authSlice'
import gameHistoryReducer from '../store/gameHistorySlice'
import { TaskInteractionScreen } from './TaskInteractionScreen'
import type { TaskInteractionContent } from '../components/TaskInteractionScreen'

vi.mock('motion/react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('motion/react')>()
  const { forwardRef, createElement } = await import('react')
  const noAnim = (tag: string) =>
    forwardRef(({ children, initial: _i, animate: _a, exit: _e, transition: _t,
      whileHover: _wh, whileTap: _wt, variants: _v, ...rest }: any, ref: any) =>
      createElement(tag, { ...rest, ref }, children)
    )
  return {
    ...actual,
    motion: new Proxy(actual.motion, { get: (_t, key: string) => noAnim(key) }),
    AnimatePresence: ({ children }: any) => children,
  }
})

vi.mock('../contexts/MusicContext', () => ({
  useMusicContext: () => ({
    musicEnabled: false, setMusicEnabled: vi.fn(),
    sfxEnabled: false, setSfxEnabled: vi.fn(),
    setCustomBgm: vi.fn(),
  }),
  coinSfx: '',
  endingBgm: '',
}))

const mockNavigate = vi.fn()
vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-router-dom')>()
  return { ...actual, useNavigate: () => mockNavigate }
})

vi.mock('../utils/request', () => ({
  post: vi.fn().mockResolvedValue({}),
  get: vi.fn().mockResolvedValue({}),
  default: {},
}))

const TASK: TaskInteractionContent = {
  taskId: 'test-study-001',
  title: 'Library Research Session',
  category: 'Study',
  description: 'Spend the afternoon at the library doing research.',
  image: '/images/study.png',
  options: [
    {
      id: 'opt-a',
      text: 'Study hard',
      resultText: 'You studied hard and gained intelligence!',
      effects: { intelligence: 2, health: -1, money: 0 },
    },
    {
      id: 'opt-b',
      text: 'Take it easy',
      resultText: 'You took it easy and felt refreshed.',
      effects: { intelligence: 0, health: 1, money: 0 },
    },
  ],
}

function makeStore() {
  return configureStore({
    reducer: { game: gameReducer, auth: authReducer, gameHistory: gameHistoryReducer },
  })
}

function renderScreen(content = TASK) {
  return render(
    <Provider store={makeStore()}>
      <MemoryRouter>
        <TaskInteractionScreen content={content} />
      </MemoryRouter>
    </Provider>
  )
}

describe('TaskInteractionScreen', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders the task title', () => {
    renderScreen()
    expect(screen.getByText('Library Research Session')).toBeInTheDocument()
  })

  it('renders the task description', () => {
    renderScreen()
    expect(screen.getByText(/spend the afternoon at the library/i)).toBeInTheDocument()
  })

  it('renders all choice options', () => {
    renderScreen()
    expect(screen.getByText('Study hard')).toBeInTheDocument()
    expect(screen.getByText('Take it easy')).toBeInTheDocument()
  })

  it('shows result text after selecting a choice', () => {
    renderScreen()
    fireEvent.click(screen.getByText('Study hard'))
    expect(screen.getByText('You studied hard and gained intelligence!')).toBeInTheDocument()
  })

  it('hides option buttons after a choice is made', () => {
    renderScreen()
    fireEvent.click(screen.getByText('Study hard'))
    // Choice buttons become hidden after selection
    expect(screen.getByText('Take it easy').closest('button')).toHaveStyle({ visibility: 'hidden' })
  })

  it('navigates to quarterly-summary when View Summary is clicked after final task', () => {
    renderScreen()
    fireEvent.click(screen.getByText('Study hard'))
    // Single task → isLastTask=true → button shows "View Summary"
    fireEvent.click(screen.getByText('View Summary'))
    expect(mockNavigate).toHaveBeenCalledWith('/quarterly-summary', expect.anything())
  })
})


describe('Campus story and interactive surprises', () => {
  beforeEach(() => vi.clearAllMocks())

  function playQuarter(store: ReturnType<typeof makeStore>, quarter: 1 | 2 | 4, selectedTasks: Task[], randomTask: Task) {
    store.dispatch(setQuarter(quarter))
    store.dispatch(confirmQuarterTasks({ quarter, selectedTasks, randomTask }))
    return render(
      <Provider store={store}>
        <MemoryRouter><TaskInteractionScreen /></MemoryRouter>
      </Provider>,
    )
  }

  const bankCard: Task = {
    id: 'q1-random-lost-bank-card', name: 'Lost Bank Card', category: 'Random', illustration: '',
    options: [{ label: 'Accept the situation', story: '', effects: { intelligence: 0, health: -1, wealth: -2 }, achievementKey: null }],
  }
  const renewal: Task = { id: 'q2-random-auto-renewal', name: 'Auto-Renewal Trap', category: 'Random', illustration: '' }

  it('applies the role ability once and keeps it used in a subsequent quarter', () => {
    const store = makeStore()
    store.dispatch(selectCharacter(characters.find(({ id }) => id === 'ordinary-student')!))
    const view = playQuarter(store, 1, [], bankCard)
    const dialog = screen.getByText('Ask the Mutual Aid Group').closest('dialog')!
    Object.defineProperty(dialog, 'showModal', { value: () => dialog.setAttribute('open', '') })
    Object.defineProperty(dialog, 'close', { value: () => dialog.removeAttribute('open') })

    fireEvent.click(screen.getByRole('button', { name: /Role Ability.*Available once/ }))
    expect(within(dialog).getByText('Health +2')).toBeVisible()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Use Ability' }))
    fireEvent.click(screen.getByRole('button', { name: /Role Ability.*Used/ }))
    expect(within(dialog).getByRole('button', { name: 'Use Ability' })).toBeDisabled()
    dialog.close()

    fireEvent.click(screen.getByRole('button', { name: 'Pay for an Express Replacement' }))
    fireEvent.click(screen.getByRole('button', { name: 'View Summary' }))
    expect(store.getState().game.currentStats).toEqual({ intelligence: 5, health: 7, wealth: 3 })
    expect(store.getState().game.runDecisions.filter(({ kind }) => kind === 'ability')).toHaveLength(1)
    view.unmount()
    playQuarter(store, 2, [], renewal)
    expect(screen.getByRole('button', { name: /Role Ability.*Used/ })).toBeVisible()
    act(() => { store.dispatch(resetGame()) })
    expect(store.getState().game.roleAbilityUsed).toBe(false)
  })

  it('blocks an ability when it would hit zero or only pay a cost at the cap', () => {
    const extraShift = getRoleAbility('hard-core-worker')!
    expect(previewRoleAbility(extraShift, { intelligence: 6, health: 1, money: 3 }).error)
      .toMatch(/zero/)
    expect(previewRoleAbility(extraShift, { intelligence: 6, health: 4, money: 10 }).error)
      .toMatch(/no room/)
  })

  it('warns before a fatal rebalanced choice, and records the actual loss and cause', () => {
    const store = makeStore()
    store.dispatch(updateStats({ intelligence: 9, health: 1, wealth: 5 }))
    playQuarter(store, 1, [{
      id: 'q1-study-canvas-notifications', name: 'Set Canvas Notifications', category: 'Study', illustration: '',
      options: [
        { label: 'Turn On Priority Notifications', story: '', effects: { intelligence: 1, health: 0, wealth: 0 }, achievementKey: null },
      ],
    }], bankCard)
    const choice = screen.getByRole('button', { name: 'Turn On Priority Notifications' })
    expect(choice).toHaveAccessibleDescription(/Intelligence \+1.*Health -1.*Ends the run/)
    fireEvent.click(choice)
    expect(screen.getByRole('status')).toHaveTextContent('Intelligence +1 · Health -1')
    fireEvent.click(screen.getByRole('button', { name: 'Next Task' }))

    expect(store.getState().game.runDecisions).toEqual([
      expect.objectContaining({
        choiceLabel: 'Turn On Priority Notifications', endsRun: true,
        change: { intelligence: 1, health: -1, wealth: 0 },
      }),
    ])
  })

  it('opens the project after a completed club choice and keeps random consequences tied to the choice', () => {
    const store = makeStore()
    const club: Task = {
      id: 'q1-study-join-academic-club', name: 'Join an Academic Club', category: 'Study', illustration: '',
      options: [
        { label: 'Skip the Clubs', story: 'You skip it.', effects: { intelligence: 0, health: 0, wealth: 0 }, achievementKey: null },
        { label: 'Join Actively', story: 'You join.', effects: { intelligence: 2, health: 0, wealth: -1 }, achievementKey: null },
      ],
    }
    playQuarter(store, 1, [club], bankCard)
    fireEvent.click(screen.getByText('Join Actively'))
    expect(screen.getByText(/look for an invitation/i)).toBeVisible()
    expect(availableCampusTask(2, store.getState().game.campusStory)).toBeUndefined()
    fireEvent.click(screen.getByRole('button', { name: 'Next Task' }))
    expect(screen.getByText('Random Event')).toBeVisible()
    expect(screen.queryByRole('button', { name: 'View Summary' })).toBeNull()
    fireEvent.click(screen.getByText('Ask Your Flatmate to Cover Groceries'))
    fireEvent.click(screen.getByRole('button', { name: 'View Summary' }))

    expect(store.getState().game.currentStats).toEqual({ intelligence: 7, health: 4, wealth: 4 })
    expect(availableCampusTask(2, store.getState().game.campusStory)?.name).toBe('A Message from the Club')
    expect(availableCampusTask(4, store.getState().game.campusStory)).toBeUndefined()
  })

  it('opens the graduation letter only after completing the project and clears the story on a new run', () => {
    const store = makeStore()
    store.dispatch(updateCampusStory('club-member'))
    const project = availableCampusTask(2, store.getState().game.campusStory)!
    const view = playQuarter(store, 2, [project], renewal)
    fireEvent.click(screen.getByRole('button', { name: 'Next Task' })) // Living allowance.
    fireEvent.click(screen.getByText('Share the Work'))
    expect(screen.getByText(/look for their message/i)).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Next Task' }))
    expect(screen.queryByRole('button', { name: 'View Summary' })).toBeNull()
    fireEvent.click(screen.getByText('Cancel and Request a Refund'))
    fireEvent.click(screen.getByRole('button', { name: 'View Summary' }))
    expect(store.getState().game.currentStats).toEqual({ intelligence: 5, health: 6, wealth: 10 })
    expect(store.getState().game.earnedAchievements).not.toContain('its-fine-i-still-have-money')

    const letter = availableCampusTask(4, store.getState().game.campusStory)!
    expect(letter.name).toBe('A Letter Before Graduation')
    view.unmount()
    playQuarter(store, 4, [letter], bankCard)
    fireEvent.click(screen.getByRole('button', { name: 'Next Task' }))
    fireEvent.click(screen.getByText('Ask for the Recommendation'))
    expect(screen.getByText(/mentor signs the letter/i)).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Next Task' }))
    fireEvent.click(screen.getByText('Pay for an Express Replacement'))
    fireEvent.click(screen.getByRole('button', { name: 'View Summary' }))
    expect(store.getState().game.campusStory).toBe('recommendation')

    store.dispatch(resetGame())
    expect(availableCampusTask(2, store.getState().game.campusStory)).toBeUndefined()
  })

  it('keeps the original paid-subscription achievement on the paid choice', () => {
    const store = makeStore()
    playQuarter(store, 2, [], renewal)
    fireEvent.click(screen.getByRole('button', { name: 'Next Task' }))
    fireEvent.click(screen.getByText('Keep the Premium Plan'))
    fireEvent.click(screen.getByRole('button', { name: 'View Summary' }))
    expect(store.getState().game.currentStats).toEqual({ intelligence: 7, health: 4, wealth: 8 })
    expect(store.getState().game.earnedAchievements).toContain('its-fine-i-still-have-money')
  })
})
