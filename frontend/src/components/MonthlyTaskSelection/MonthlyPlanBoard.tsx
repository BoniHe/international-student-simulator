import { translate, useLanguage, LocalizedImage } from '../../i18n/locale'
import { useState, useEffect } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { type Task, MAX_PLAYER_SELECTIONS } from './types'
import { SelectedSlot } from './SelectedSlot'
import { TaskOrderButton } from './TaskOrderButton'
import { selectedTasksTitle, selectedTasksBg, taskConfirmBottom } from './images'

// Panel: 360×340px. Slot cards: 300×68px (px-[30px] gives 300px inner width).
// selected-tasks-title.png: 2508×627 (4:1) — header at 360px wide → 90px tall naturally.
// selected-tasks.png: 2508×627 (4:1) — CSS background stretched.
// task-confirm-bottom.png: 1448×1086 (4:3) — confirm button image.

interface Props {
  selectedTasks: (Task | undefined)[]
  selectedCount: number
  allSelected: boolean
  onRemove: (id: string) => void
  onMoveEarlier: (id: string) => void
  committing: boolean
  onConfirm: () => void
}

export function MonthlyPlanBoard({
  selectedTasks,
  selectedCount,
  allSelected,
  onRemove,
  onMoveEarlier,
  committing,
  onConfirm,
}: Props) {
  useLanguage()
  const [randomSlotFinished, setRandomSlotFinished] = useState(false)

  useEffect(() => {
    if (!allSelected) {
      setRandomSlotFinished(false)
    }
  }, [allSelected])

  return (
    <div
      className="relative flex shrink-0 flex-col"
      style={{
        width: '360px',
        height: 'auto',
        backgroundImage: `url(${selectedTasksBg})`,
        backgroundSize: '100% 100%',
        backgroundRepeat: 'no-repeat',
      }}
    >
      {/* Header — title image with text overlaid */}
      <div className="relative shrink-0 flex items-center justify-center" style={{ height: '66px' }}>
        <LocalizedImage
          src={selectedTasksTitle}
          alt=""
          className="absolute inset-0 w-full h-full"
          style={{ objectFit: 'contain', objectPosition: 'center' }}
        />
        <p className="relative font-serif font-bold text-desk-dark" style={{ marginTop: '-16px' }}>{translate("Selected This Quarter")}</p>
      </div>

      {/* Count label */}
      <p className="shrink-0 text-center font-serif text-xs text-desk-mid py-1">{translate("Selected ")}{translate(selectedCount)}/{translate(MAX_PLAYER_SELECTIONS)}
      </p>

      {/* Slot cards + confirm button */}
      <div className="flex flex-col gap-2 px-[30px] pb-3">
        {Array.from({ length: MAX_PLAYER_SELECTIONS }, (_, index) => {
          const task = selectedTasks[index]
          return (
            <div className="plan-order-row" key={task?.id ?? `empty-${index}`}>
              <SelectedSlot
                task={task}
                disabled={committing}
                onRemove={() => task && onRemove(task.id)}
              />
              {task && (
                <TaskOrderButton
                  name={task.name}
                  disabled={index === 0 || committing}
                  onMove={() => onMoveEarlier(task.id)}
                />
              )}
            </div>
          )
        })}

        {/* Random event slot - only shows when all tasks are selected */}
        <AnimatePresence>
          {allSelected && (
            <motion.div
              key="random-task-slot"
              initial={{ opacity: 0, scale: 1.05, y: -40 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 1.05, y: -40 }}
              transition={{ delay: 0.6, duration: 0.4, ease: 'easeOut' }}
              onAnimationComplete={(definition) => {
                if (typeof definition === 'object' && !Array.isArray(definition) && (definition as Record<string, unknown>).opacity === 1) {
                  setRandomSlotFinished(true)
                }
              }}
            >
              <SelectedSlot
                task={undefined}
                onRemove={() => {}}
                placeholder={translate("Random Task")}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Confirm button — appears only after random slot animation finishes */}
        <AnimatePresence>
          {allSelected && randomSlotFinished && (
            <motion.button
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0, scale: [1, 1.04, 1] }}
              exit={{ opacity: 0, y: 8 }}
              transition={{
                opacity: { duration: 0.25 },
                y: { duration: 0.25 },
                scale: { duration: 1.4, repeat: Infinity, ease: 'easeInOut' },
              }}
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.96 }}
              onClick={onConfirm}
              disabled={committing}
              className="w-full"
              style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}
            >
              <LocalizedImage src={taskConfirmBottom} alt="Start Month" className="w-full h-auto" />
            </motion.button>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
