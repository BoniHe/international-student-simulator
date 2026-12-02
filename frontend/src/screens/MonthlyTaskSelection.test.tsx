import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { Provider } from 'react-redux'
import { configureStore } from '@reduxjs/toolkit'
import gameReducer from '../slices/gameSlice'
import authReducer from '../slices/authSlice'
import gameHistoryReducer from '../store/gameHistorySlice'
import { MonthlyTaskSelection } from './MonthlyTaskSelection'

vi.mock('motion/react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('motion/react')>()
  const { forwardRef, createElement } = await import('react')
  const noAnim = (tag: string) =>
    forwardRef(
      (
        {
          children,
          initial: _i,
          animate: _a,
          exit: _e,
          transition: _t,
          whileHover: _wh,
          whileTap: _wt,
          layout: _l,
          layoutId: _li,
          variants: _v,
          ...rest
        }: any,
        ref: any,
      ) => createElement(tag, { ...rest, ref }, children),
    )
  return {
    ...actual,
    motion: new Proxy(actual.motion, { get: (_t, key: string) => noAnim(key) }),
    AnimatePresence: ({ children }: any) => children,
    LayoutGroup: ({ children }: any) => children,
  }
})

vi.mock('../contexts/MusicContext', () => ({
  useMusicContext: () => ({
    musicEnabled: false,
    setMusicEnabled: vi.fn(),
    sfxEnabled: false,
    setSfxEnabled: vi.fn(),
    setCustomBgm: vi.fn(),
  }),
}))

const MOCK_EVENTS = [
  {
    _id: '1',
    eventKey: 'study-001',
    title: 'Go to Lecture',
    category: 'study' as const,
    quarter: 1,
    description: '',
    options: [],
    achievementKey: null,
  },
  {
    _id: '2',
    eventKey: 'study-002',
    title: 'Study Group',
    category: 'study' as const,
    quarter: 1,
    description: '',
    options: [],
    achievementKey: null,
  },
  {
    _id: '3',
    eventKey: 'social-001',
    title: 'Join a Club',
    category: 'social' as const,
    quarter: 1,
    description: '',
    options: [],
    achievementKey: null,
  },
]

vi.mock('../api/events', () => ({
  fetchEventsByQuarter: vi.fn(),
  fetchRandomEvent: vi.fn(),
}))

const mockNavigate = vi.fn()
vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-router-dom')>()
  return { ...actual, useNavigate: () => mockNavigate }
})

import { fetchEventsByQuarter, fetchRandomEvent } from '../api/events'

function makeStore() {
  return configureStore({
    reducer: { game: gameReducer, auth: authReducer, gameHistory: gameHistoryReducer },
  })
}

function renderScreen(store = makeStore()) {
  return render(
    <Provider store={store}>
      <MemoryRouter>
        <MonthlyTaskSelection />
      </MemoryRouter>
    </Provider>,
  )
}

describe('MonthlyTaskSelection', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(fetchEventsByQuarter).mockResolvedValue({ quarter: 1, events: MOCK_EVENTS })
  })

  it('shows loading state before API responds', () => {
    vi.mocked(fetchEventsByQuarter).mockReturnValue(new Promise(() => {}))
    renderScreen()
    expect(screen.getByText(/loading tasks/i)).toBeInTheDocument()
  })

  it('shows tasks after API responds', async () => {
    renderScreen()
    await waitFor(() => expect(screen.getByText('Go to Lecture')).toBeInTheDocument())
    expect(screen.getByText('Study Group')).toBeInTheDocument()
  })

  it('renders Available Tasks panel', async () => {
    renderScreen()
    await waitFor(() => expect(screen.getByText('Available Tasks')).toBeInTheDocument())
  })

  it('renders Selected This Quarter panel', async () => {
    renderScreen()
    await waitFor(() => expect(screen.getByText('Selected This Quarter')).toBeInTheDocument())
  })

  it('shows tasks for the active category only', async () => {
    renderScreen()
    await waitFor(() => expect(screen.getByText('Go to Lecture')).toBeInTheDocument())
    // Study is the default active category — social task should not be visible
    expect(screen.queryByText('Join a Club')).not.toBeInTheDocument()
  })

  it('keeps the illustration when moving a task to the compact plan and back', async () => {
    vi.stubGlobal('innerWidth', 844)
    try {
      renderScreen()
      const available = await screen.findByRole('button', { name: 'Go to Lecture' })
      const illustration = available.querySelector('img')?.getAttribute('src')
      expect(illustration).toBeTruthy()

      fireEvent.click(available)
      expect(screen.queryByRole('button', { name: 'Go to Lecture' })).toBeNull()
      const selected = screen.getByRole('button', { name: 'Remove Go to Lecture' })
      expect(selected.closest('li')?.querySelector('img')).toHaveAttribute('src', illustration)

      fireEvent.click(selected)
      expect(
        screen.getByRole('button', { name: 'Go to Lecture' }).querySelector('img'),
      ).toHaveAttribute('src', illustration)
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('requires four distinct tasks and preserves their order when starting with one random event', async () => {
    const extra = ['Outline an Essay', 'Visit the Library', 'Review Notes'].map((title, index) => ({
      ...MOCK_EVENTS[0],
      _id: String(index + 4),
      eventKey: `study-extra-${index}`,
      title,
    }))
    vi.mocked(fetchEventsByQuarter).mockResolvedValue({
      quarter: 1,
      events: [...MOCK_EVENTS, ...extra],
    })
    const event = {
      ...MOCK_EVENTS[0],
      eventKey: 'random-001',
      title: 'A Surprise',
      category: 'random' as const,
    }
    vi.mocked(fetchRandomEvent)
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce({ event })
    const store = makeStore()
    renderScreen(store)

    const start = screen.getByRole('button', { name: /start quarter/i })
    expect(screen.getByText('Random Event')).toBeInTheDocument()
    const first = await screen.findByRole('button', { name: /go to lecture/i })
    fireEvent.click(first)
    for (const title of ['Study Group', 'Outline an Essay']) {
      fireEvent.click(screen.getByRole('button', { name: new RegExp(title, 'i') }))
    }
    expect(screen.getByText('3 / 4')).toBeInTheDocument()
    expect(start).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: /visit the library/i }))
    expect(screen.getByText('4 / 4')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /review notes/i })).toBeDisabled()

    fireEvent.click(screen.getByRole('button', { name: /move earlier.*study group/i }))
    fireEvent.click(start)
    await screen.findByRole('alert')
    expect(mockNavigate).not.toHaveBeenCalled()
    expect(screen.getByText('4 / 4')).toBeInTheDocument()
    fireEvent.click(start)
    await waitFor(() =>
      expect(mockNavigate).toHaveBeenCalledWith('/task-interaction', { replace: true }),
    )
    const plan = store.getState().game.quarters[1]
    expect(plan?.selectedTasks.map(({ name }) => name)).toEqual([
      'Study Group',
      'Go to Lecture',
      'Outline an Essay',
      'Visit the Library',
    ])
    expect(plan?.randomTask?.id).toBe('random-001')
  })

  it('shows no tasks when API returns empty events', async () => {
    vi.mocked(fetchEventsByQuarter).mockResolvedValue({ quarter: 1, events: [] })
    renderScreen()
    await waitFor(() => expect(screen.queryByText(/loading tasks/i)).not.toBeInTheDocument())
    expect(screen.queryByText('Go to Lecture')).not.toBeInTheDocument()
  })
})
