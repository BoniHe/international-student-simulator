import { useCompactLayout } from '../mobile/useCompactLayout'
import { translate, useLanguage, LocalizedImage } from '../i18n/locale'
import { MobileFrame, MobileStats } from '../mobile/layout'
import { useState, useEffect, useRef } from 'react'
import { AnimatePresence, motion, LayoutGroup } from 'motion/react'
import { useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import type { RootState } from '../store'
import taskBg from '../assets/CommonImage/common-background.png'
import { taskTip } from '../components/MonthlyTaskSelection/images'
import { CompactTaskPlanner } from '../components/MonthlyTaskSelection/CompactTaskPlanner'
import { fetchEventsByQuarter, fetchRandomEvent } from '../api/events'
import { confirmQuarterTasks } from '../slices/gameSlice'
import { availableCampusTask } from '../game/campusStory'
import type { AppDispatch } from '../store'
import {
  AttributeBar,
  CategoryPanel,
  MonthHeader,
  MonthlyPlanBoard,
  TaskList,
  MAX_PLAYER_SELECTIONS,
  mapEventToTask,
  type Category,
  type Task,
} from '../components/MonthlyTaskSelection'
import { SettingsModal } from '../components/TitleScreen/SettingsModal'
import { useMusicContext } from '../contexts/MusicContext'
import settingImg from '../assets/CommonImage/setting.png'

export function MonthlyTaskSelection() {
  useLanguage()
  const compact = useCompactLayout(1120)
  const navigate = useNavigate()
  const dispatch = useDispatch<AppDispatch>()
  const quarter = useSelector((s: RootState) => s.game.currentQuarter) as 1 | 2 | 3 | 4
  const currentStats = useSelector((s: RootState) => s.game.currentStats)
  const campusStory = useSelector((s: RootState) => s.game.campusStory)
  const { musicEnabled, setMusicEnabled, sfxEnabled, setSfxEnabled } = useMusicContext()
  const [activeCategory, setActiveCategory] = useState<Category>('Study')
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [committing, setCommitting] = useState(false)
  const confirmation = useRef<AbortController | null>(null)
  useEffect(() => () => confirmation.current?.abort(), [])
  const [showFullToast, setShowFullToast] = useState(false)
  const [showSettingsModal, setShowSettingsModal] = useState(false)

  useEffect(() => {
    let cancelled = false
    setLoading(true)

    const attempt = (retriesLeft: number) => {
      fetchEventsByQuarter(quarter)
        .then(({ events }) => {
          if (!cancelled) {
            setTasks(events.map(mapEventToTask))
            setLoading(false)
          }
        })
        .catch(() => {
          if (cancelled) return
          if (retriesLeft > 0) {
            setTimeout(() => attempt(retriesLeft - 1), 2000)
          } else {
            setLoading(false)
          }
        })
    }

    attempt(2)
    return () => { cancelled = true }
  }, [quarter])

  const campusTask = availableCampusTask(quarter, campusStory)
  const quarterTasks = campusTask ? [campusTask, ...tasks] : tasks
  const visibleTasks = quarterTasks.filter(
    (t) => t.category === activeCategory && !selectedIds.includes(t.id)
  )
  const selectedTasks: (Task | undefined)[] = selectedIds.map(
    (id) => quarterTasks.find((t) => t.id === id)
  )

  function toggleTask(id: string) {
    if (confirmation.current) return
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((s) => s !== id)
      if (prev.length >= MAX_PLAYER_SELECTIONS) {
        setShowFullToast(true)
        setTimeout(() => setShowFullToast(false), 2500)
        return prev
      }
      return [...prev, id]
    })
  }

  function moveEarlier(id: string) {
    if (confirmation.current) return
    setSelectedIds((current) => {
      const position = current.indexOf(id)
      if (position <= 0) return current
      const reordered = [...current]
      reordered[position - 1] = current[position]
      reordered[position] = current[position - 1]
      return reordered
    })
  }

  async function handleConfirm() {
    const chosen = selectedTasks.filter((task): task is Task => task !== undefined)
    if (confirmation.current || chosen.length !== MAX_PLAYER_SELECTIONS) return

    const attempt = new AbortController()
    confirmation.current = attempt
    setCommitting(true)
    let randomTask: Task

    try {
      const { event } = await fetchRandomEvent(quarter)
      randomTask = mapEventToTask(event)
    } catch {
      randomTask = { id: 'random-fallback', category: 'Study', name: 'Random Event', illustration: '' }
    }

    if (attempt.signal.aborted) return
    dispatch(confirmQuarterTasks({ quarter, selectedTasks: chosen, randomTask }))
    navigate('/task-interaction')
  }

  if (compact) {
    return (
      <MobileFrame
        title={`Quarter ${quarter}`}
        theme="task-journal"
        onSettings={() => setShowSettingsModal(true)}
      >
        <MobileStats {...currentStats} />
        <CompactTaskPlanner
          category={activeCategory}
          onCategoryChange={setActiveCategory}
          tasks={visibleTasks}
          selectedTasks={selectedTasks}
          selectedCount={selectedIds.length}
          loading={loading}
          committing={committing}
          onMoveEarlier={moveEarlier}
          onToggle={toggleTask}
          onConfirm={handleConfirm}
        />
        {showSettingsModal && (
          <SettingsModal
            musicEnabled={musicEnabled}
            sfxEnabled={sfxEnabled}
            onMusicToggle={setMusicEnabled}
            onSfxToggle={setSfxEnabled}
            onClose={() => setShowSettingsModal(false)}
          />
        )}
      </MobileFrame>
    )
  }
  return (
    <div
      className="flex h-dvh w-full flex-col overflow-auto"
      style={{
        backgroundImage: `url(${taskBg})`,
        backgroundSize: '100% 100%',
      }}
    >
      <AttributeBar
        intelligence={currentStats.intelligence}
        health={currentStats.health}
        wealth={currentStats.wealth}
      />

      <div className="flex flex-1 flex-col items-center" style={{ marginTop: -34 }}>
        <MonthHeader quarter={quarter} />

        <LayoutGroup id="selection-sync">
          <div className="flex" style={{ width: '1090px', height: '100%', marginTop: 88 }}>
            <CategoryPanel active={activeCategory} onSelect={setActiveCategory} />

            <AnimatePresence mode="popLayout">
              <motion.div
                key={activeCategory}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.3 }}
                className="flex flex-1"
              >
                <TaskList
                  activeCategory={activeCategory}
                  tasks={visibleTasks}
                  selectedIds={selectedIds}
                  onToggle={toggleTask}
                  loading={loading}
                />
              </motion.div>
            </AnimatePresence>

            <div className="flex">
              <MonthlyPlanBoard
                selectedTasks={selectedTasks}
                selectedCount={selectedIds.length}
                allSelected={selectedIds.length === MAX_PLAYER_SELECTIONS}
                onRemove={toggleTask}
                onMoveEarlier={moveEarlier}
                committing={committing}
                onConfirm={handleConfirm}
              />
            </div>
          </div>
        </LayoutGroup>
      </div>

      {/* Toast */}
      <AnimatePresence>
        {showFullToast && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            transition={{ duration: 0.2 }}
            className="fixed bottom-10 left-1/2 -translate-x-1/2 z-[9999] rounded-lg bg-desk-dark px-6 py-3 shadow-xl"
          >
            <p className="font-serif text-sm font-bold text-btn-text">{translate("You've selected enough tasks — ready to start!")}</p>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="w-full shrink-0" style={{ height: '104px', marginBottom: 100 }}>
        <LocalizedImage
          src={taskTip}
          alt="Tip"
          className="h-full w-full"
          style={{ objectFit: 'contain', objectPosition: 'center' }}
        />
      </div>

      <button
        type="button"
        onClick={() => setShowSettingsModal(true)}
        className="fixed bottom-[2vh] right-[2vw] z-30 w-[54px] transition duration-200 hover:rotate-45 hover:scale-110 active:scale-95 sm:w-[74px]"
        aria-label={translate("Settings")}
      >
        <LocalizedImage src={settingImg} alt="Settings" className="w-full drop-shadow-lg" />
      </button>

      {showSettingsModal && (
        <SettingsModal
          musicEnabled={musicEnabled}
          sfxEnabled={sfxEnabled}
          onMusicToggle={setMusicEnabled}
          onSfxToggle={setSfxEnabled}
          onClose={() => setShowSettingsModal(false)}
        />
      )}
    </div>
  )
}
