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
    forwardRef(({ children, initial: _i, animate: _a, exit: _e, transition: _t,
      whileHover: _wh, whileTap: _wt, layout: _l, layoutId: _li, variants: _v, ...rest }: any, ref: any) =>
      createElement(tag, { ...rest, ref }, children)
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
    musicEnabled: false, setMusicEnabled: vi.fn(),
    sfxEnabled: false, setSfxEnabled: vi.fn(),
    setCustomBgm: vi.fn(),
  }),
}))

const MOCK_EVENTS = [
  { _id: '1', eventKey: 'study-001', title: 'Go to Lecture', category: 'study' as const, quarter: 1, description: '', options: [], achievementKey: null },
  { _id: '2', eventKey: 'study-002', title: 'Study Group', category: 'study' as const, quarter: 1, description: '', options: [], achievementKey: null },
  { _id: '3', eventKey: 'social-001', title: 'Join a Club', category: 'social' as const, quarter: 1, description: '', options: [], achievementKey: null },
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
    </Provider>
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
      expect(selected.querySelector('img')).toHaveAttribute('src', illustration)

      fireEvent.click(selected)
      expect(screen.getByRole('button', { name: 'Go to Lecture' }).querySelector('img'))
        .toHaveAttribute('src', illustration)
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('starts tasks in the new order, leaving the surprise after the chosen tasks', async () => {
    const store = makeStore()
    vi.mocked(fetchRandomEvent).mockResolvedValue({
      event: { ...MOCK_EVENTS[0], eventKey: 'surprise', category: 'random' },
    })
    renderScreen(store)
    fireEvent.click(await screen.findByRole('button', { name: 'Go to Lecture' }))
    fireEvent.click(screen.getByRole('button', { name: 'Study Group' }))
    fireEvent.click(screen.getByRole('button', { name: 'Social' }))
    fireEvent.click(screen.getByRole('button', { name: 'Join a Club' }))
    fireEvent.click(screen.getByRole('button', { name: 'Move one place earlier: Join a Club' }))
    fireEvent.click(screen.getByRole('button', { name: 'Move one place earlier: Join a Club' }))
    expect(screen.getByRole('button', { name: 'Move one place earlier: Join a Club' })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Start Month' }))
    await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith('/task-interaction'))
    expect(store.getState().game.quarters[1]?.selectedTasks.map((task) => task.id))
      .toEqual(['social-001', 'study-001', 'study-002'])
    expect(store.getState().game.quarters[1]?.randomTask?.id).toBe('surprise')
  })

  it('shows no tasks when API returns empty events', async () => {
    vi.mocked(fetchEventsByQuarter).mockResolvedValue({ quarter: 1, events: [] })
    renderScreen()
    await waitFor(() => expect(screen.queryByText(/loading tasks/i)).not.toBeInTheDocument())
    expect(screen.queryByText('Go to Lecture')).not.toBeInTheDocument()
  })
})
