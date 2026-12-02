import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { fetchEventsByQuarter, fetchRandomEvent } from '../api/events'
import {
  getTaskFocus,
  mapEventToTask,
  MAX_PLAYER_SELECTIONS,
  type Task,
} from '../components/MonthlyTaskSelection/types'
import { SettingsModal } from '../components/TitleScreen/SettingsModal'
import { useMusicContext } from '../contexts/MusicContext'
import { translate as t, useLanguage } from '../i18n/locale'
import { MobileStats } from '../mobile/layout'
import { confirmQuarterTasks } from '../slices/gameSlice'
import { availableCampusTask } from '../game/campusStory'
import type { AppDispatch, RootState } from '../store'
import '../entry.css'
import '../quarter-planner.css'

const categories = ['Study', 'Social', 'Entertainment'] as const
type PlannerCategory = (typeof categories)[number]

function taskTitle(task: Task) {
  return t(task.name)
}

async function drawRandomTask(quarter: number): Promise<Task> {
  const { event } = await fetchRandomEvent(quarter)
  const task = mapEventToTask(event)
  if (!task.options?.length) return task
  const option = task.options[Math.floor(Math.random() * task.options.length)]
  return { ...task, options: [option] }
}

export function MonthlyTaskSelection() {
  useLanguage()
  const navigate = useNavigate()
  const dispatch = useDispatch<AppDispatch>()
  const { currentQuarter, currentStats, campusStory } = useSelector(
    (state: RootState) => state.game,
  )
  const quarter = currentQuarter as 1 | 2 | 3 | 4
  const { musicEnabled, setMusicEnabled, sfxEnabled, setSfxEnabled } = useMusicContext()
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [activeCategory, setActiveCategory] = useState<PlannerCategory>('Study')
  const [catalog, setCatalog] = useState<{
    quarter: number
    tasks: Task[]
    status: 'loaded' | 'failed'
  } | null>(null)
  const loadState = catalog?.quarter === quarter ? catalog.status : 'loading'
  const apiTasks = catalog?.quarter === quarter ? catalog.tasks : []
  const campusTask = availableCampusTask(quarter, campusStory)
  const tasks = campusTask ? [campusTask, ...apiTasks] : apiTasks
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [confirming, setConfirming] = useState(false)
  const [startError, setStartError] = useState('')
  const [showSettings, setShowSettings] = useState(false)
  const requestInProgress = useRef<AbortController | null>(null)
  useEffect(() => () => requestInProgress.current?.abort(), [])
  const availableList = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let cancelled = false
    let timer: ReturnType<typeof setTimeout> | undefined
    const attempt = (retriesLeft: number) => {
      fetchEventsByQuarter(quarter)
        .then(({ events }) => {
          if (cancelled) return
          setCatalog({
            quarter,
            tasks: events.filter((event) => event.category !== 'random').map(mapEventToTask),
            status: 'loaded',
          })
        })
        .catch(() => {
          if (cancelled) return
          if (retriesLeft > 0) timer = setTimeout(() => attempt(retriesLeft - 1), 2000)
          else setCatalog({ quarter, tasks: [], status: 'failed' })
        })
    }

    attempt(2)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [quarter, loadAttempt])

  const selectedTasks = selectedIds.flatMap((id) => {
    const task = tasks.find((candidate) => candidate.id === id)
    return task ? [task] : []
  })
  const availableTasks = tasks.filter((task) => !selectedIds.includes(task.id))
  const visibleTasks = availableTasks.filter((task) => task.category === activeCategory)
  const full = selectedTasks.length === MAX_PLAYER_SELECTIONS

  function changePlan(ids: string[]) {
    if (requestInProgress.current) return
    setStartError('')
    setSelectedIds(ids)
  }

  function moveTask(index: number, offset: -1 | 1) {
    const order = selectedTasks.map(({ id }) => id)
    const target = index + offset
    if (target < 0 || target >= order.length) return
    const [task] = order.splice(index, 1)
    order.splice(target, 0, task)
    changePlan(order)
  }

  async function handleConfirm() {
    if (requestInProgress.current || !full || loadState !== 'loaded') return
    const attempt = new AbortController()
    requestInProgress.current = attempt
    setConfirming(true)
    setStartError('')
    try {
      const randomTask = await drawRandomTask(quarter)
      if (attempt.signal.aborted) return
      dispatch(confirmQuarterTasks({ quarter, selectedTasks, randomTask }))
      navigate('/task-interaction', { replace: true })
    } catch {
      if (!attempt.signal.aborted) {
        setStartError('Could not draw a random event. Your selections are still here.')
      }
    } finally {
      requestInProgress.current = null
      if (!attempt.signal.aborted) setConfirming(false)
    }
  }

  return (
    <main className="entry-screen quarter-planner">
      <div className="entry-page planner-page">
        <header className="entry-toolbar planner-toolbar">
          <button
            type="button"
            className="entry-button entry-button--small"
            onClick={() => navigate('/')}
          >
            <span aria-hidden="true">←</span> {t('Back to Home')}
          </button>
          <button
            type="button"
            className="entry-button entry-button--small"
            onClick={() => setShowSettings(true)}
          >
            {t('Settings')}
          </button>
        </header>
        <div className="planner-content">
          <div className="planner-heading">
            <div>
              <p className="planner-quarter">{t(`Quarter ${quarter}`)}</p>
              <h1>{t('Plan Your Quarter')}</h1>
              <p className="planner-note">
                {t('Add four tasks to your plan. One random event is drawn when you start.')}
              </p>
            </div>
            <MobileStats {...currentStats} />
          </div>
          <div className="planner-panels">
            <section className="planner-panel planner-browser" aria-labelledby="planner-available">
              <h2 id="planner-available">{t('Available Tasks')}</h2>
              <nav className="planner-filters" aria-label={t('Available Tasks')}>
                {categories.map((category) => (
                  <button
                    type="button"
                    key={category}
                    aria-pressed={activeCategory === category}
                    onClick={() => {
                      setActiveCategory(category)
                      if (availableList.current) availableList.current.scrollTop = 0
                    }}
                  >
                    {t(category)}
                    <span aria-hidden="true">
                      {availableTasks.filter((task) => task.category === category).length}
                    </span>
                  </button>
                ))}
              </nav>
              <div
                className="planner-catalog"
                ref={availableList}
                tabIndex={0}
                aria-labelledby="planner-available"
                role="region"
              >
                {loadState === 'loading' && <p role="status">{t('Loading tasks…')}</p>}
                {loadState === 'failed' && (
                  <div role="alert">
                    <p>{t('Could not load tasks. Please try again.')}</p>
                    <button
                      className="entry-button entry-button--small"
                      type="button"
                      onClick={() => {
                        setCatalog(null)
                        setLoadAttempt(loadAttempt + 1)
                      }}
                    >
                      {t('Retry')}
                    </button>
                  </div>
                )}
                {loadState === 'loaded' && visibleTasks.length === 0 && (
                  <p>{t('No available tasks in this category.')}</p>
                )}
                {loadState === 'loaded' &&
                  visibleTasks.map((task) => (
                    <button
                      key={task.id}
                      type="button"
                      className="planner-task"
                      data-sfx="task-select"
                      disabled={full || confirming}
                      onClick={() => changePlan([...selectedTasks.map(({ id }) => id), task.id])}
                    >
                      <img src={task.illustration} alt="" />
                      <span>
                        <strong>{taskTitle(task)}</strong>
                        {task.storyTask && <small>{t('Story Task')}</small>}
                        {task.options?.length ? (
                          <small>{t(getTaskFocus(task) ?? 'Mixed effects')}</small>
                        ) : null}
                      </span>
                      <span className="planner-add" aria-hidden="true">
                        +
                      </span>
                    </button>
                  ))}
              </div>
            </section>

            <aside className="planner-panel planner-plan" aria-labelledby="planner-selected">
              <div className="planner-progress">
                <h2 id="planner-selected">{t('Selected This Quarter')}</h2>
                <span role="status" aria-live="polite">
                  {selectedTasks.length} / {MAX_PLAYER_SELECTIONS}
                </span>
              </div>
              <ol className="planner-slots">
                {Array.from({ length: MAX_PLAYER_SELECTIONS }, (_, index) => {
                  const task = selectedTasks[index]
                  return (
                    <li key={index} className="planner-slot" data-filled={!!task}>
                      <span className="planner-slot-index" aria-hidden="true">
                        {index + 1}
                      </span>
                      <span className="planner-slot-title">
                        {task && <img src={task.illustration} alt="" />}
                        {task ? taskTitle(task) : t('Empty task slot')}
                      </span>
                      {task && (
                        <div className="planner-order">
                          <button
                            type="button"
                            disabled={confirming || index === 0}
                            onClick={() => moveTask(index, -1)}
                            aria-label={`${t('Move earlier')} · ${taskTitle(task)}`}
                          >
                            ↑
                          </button>
                          <button
                            type="button"
                            disabled={confirming || index === selectedTasks.length - 1}
                            onClick={() => moveTask(index, 1)}
                            aria-label={`${t('Move later')} · ${taskTitle(task)}`}
                          >
                            ↓
                          </button>
                          <button
                            type="button"
                            disabled={confirming}
                            onClick={() =>
                              changePlan(
                                selectedTasks
                                  .filter(({ id }) => id !== task.id)
                                  .map(({ id }) => id),
                              )
                            }
                            aria-label={t(`Remove ${task.name}`)}
                          >
                            ×
                          </button>
                        </div>
                      )}
                    </li>
                  )
                })}
              </ol>
              <div className="planner-random">
                <span aria-hidden="true">✦</span>
                <div>
                  <strong>{t('Random Event')}</strong>
                  <small>{t('Drawn when the quarter starts')}</small>
                </div>
              </div>
              {startError && (
                <p role="alert" className="planner-error">
                  {t(startError)}
                </p>
              )}
              <button
                className="entry-button entry-button--primary planner-start"
                type="button"
                disabled={!full || confirming}
                onClick={handleConfirm}
              >
                {t(confirming ? 'Drawing an event…' : 'Start Quarter')}{' '}
                <span aria-hidden="true">→</span>
              </button>
            </aside>
          </div>
        </div>
      </div>
      {showSettings && (
        <SettingsModal
          musicEnabled={musicEnabled}
          sfxEnabled={sfxEnabled}
          onMusicToggle={setMusicEnabled}
          onSfxToggle={setSfxEnabled}
          onClose={() => setShowSettings(false)}
        />
      )}
    </main>
  )
}
