import { translate, useLanguage, LocalizedImage } from '../../i18n/locale'
import { motion } from 'motion/react'
import { useId } from 'react'
import { isSocialMilestone } from '../../game/runJournal'
import { availableTasks, taskChoiceBg } from '../MonthlyTaskSelection/images'
import type { ChoiceOption, TaskInteractionContent } from './types'
import { taskRequiresChoice } from './utils'
import { applyTaskEffects, describeEffects, statChange, statsAtZero, type TaskStats } from './effects'

interface Props {
  currentTask: TaskInteractionContent
  taskIndex: number
  totalTasks: number
  selectedOption: ChoiceOption | null
  isLastTask: boolean
  onChoice: (option: ChoiceOption) => void
  onNext: () => void
  showArtwork?: boolean
  storyNote?: string
  currentStats?: TaskStats
  choiceChange?: TaskStats | null
}

export function TaskChoicePanel({
  currentTask,
  taskIndex,
  totalTasks,
  selectedOption,
  isLastTask,
  onChoice,
  onNext,
  showArtwork = false,
  storyNote,
  currentStats,
  choiceChange,
}: Props) {
  useLanguage()
  const optionHelpId = useId()
  const isRandomEvent = !!currentTask.isRandomEvent
  const isLivingExpenses = currentTask.taskId === 'living-expenses'
  const requiresChoice = taskRequiresChoice(currentTask)
  const showNext = !requiresChoice || selectedOption !== null

  return (
    <section
      className="task-choice-panel relative flex h-[680px] flex-col px-10 pb-9 pt-14"
      style={{
        backgroundImage: `url(${taskChoiceBg})`,
        backgroundSize: '100% 100%',
        backgroundRepeat: 'no-repeat',
      }}
    >
      <div className="task-choice-meta flex h-[24px] items-center justify-between font-serif text-sm font-bold text-desk-mid">
        <span>
          {translate(isLivingExpenses
            ? 'Living Allowance'
            : isRandomEvent
              ? 'Random Event'
              : currentTask.category)}
        </span>
        <span>{translate("Task ")}{translate(taskIndex + 1)}/{translate(totalTasks)}
        </span>
      </div>

      <h1 className="task-choice-title mt-3 flex min-h-[60px] items-start font-serif text-[28px] font-bold leading-[1.2] text-desk-dark">
        {translate(currentTask.title)}
      </h1>

      {isLivingExpenses ? (() => {
        const [allowanceText, quoteRaw] = currentTask.description.split('\n\n')
        const lastDash = quoteRaw?.lastIndexOf(' — ') ?? -1
        const quoteLine = lastDash >= 0 ? quoteRaw.slice(0, lastDash) : quoteRaw
        const quoteAuthor = lastDash >= 0 ? quoteRaw.slice(lastDash + 3) : ''
        return (
          <div className="task-choice-story mt-2 flex flex-1 flex-col">
            <p className="font-serif text-[15px] italic leading-[1.55] text-[#5d4935]">
              {translate(allowanceText)}
            </p>
            <motion.div
              initial={{ opacity: 0, filter: 'blur(6px)' }}
              animate={{ opacity: 1, filter: 'blur(0px)' }}
              transition={{ delay: 0.3, duration: 0.9, ease: 'easeOut' }}
              className="my-auto flex flex-col items-center gap-2 text-center"
            >
              <p className="font-serif text-[17px] italic leading-[1.7] text-[#6b4226]">
                {translate(quoteLine)}
              </p>
              <p className="font-serif text-[14px] italic text-[#6b4226]">
                — {translate(quoteAuthor)}
              </p>
            </motion.div>
          </div>
        )
      })() : (
        <p className="task-choice-story mt-2 flex-1 overflow-hidden font-serif text-[15px] italic leading-[1.55] text-[#5d4935]">
          {translate(selectedOption ? selectedOption.resultText : currentTask.description)}
          {selectedOption && choiceChange && (
            <strong className="decision-outcome" role="status">{describeEffects(choiceChange)}</strong>
          )}
          {selectedOption && storyNote && <strong className="campus-story-note">{translate(storyNote)}</strong>}
        </p>
      )}

      {showArtwork && currentTask.image && (
        <img className="journal-event-art" src={currentTask.image} alt="" />
      )}

      <div className="task-choice-actions mt-4 flex flex-col gap-2">
        {requiresChoice &&
          currentTask.options.map((option, index) => {
            const projected = currentStats && applyTaskEffects(currentStats, option.effects)
            const change = projected && currentStats && statChange(currentStats, projected)
            const endsRun = projected && statsAtZero(projected)
            const connects = isSocialMilestone(currentTask.taskId, option.text)
            const helpId = `${optionHelpId}-${index}`
            const label = translate(option.text)
            return (
              <button
                key={option.id}
                type="button"
                data-sfx="make-choice"
                aria-label={label}
                aria-describedby={change ? helpId : undefined}
                onClick={() => !selectedOption && onChoice(option)}
                className="relative h-[60px] w-full shrink-0 cursor-pointer text-left transition hover:scale-[1.01] active:scale-[0.985]"
                style={{
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  visibility: selectedOption ? 'hidden' : 'visible',
                }}
              >
                <LocalizedImage
                  src={availableTasks}
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 h-full w-full"
                  style={{ objectFit: 'fill' }}
                />
                <span className="relative flex h-full items-center px-7 font-serif text-[17px] font-bold leading-snug text-desk-dark">
                  {label}
                  {change && (
                    <small className="story-choice-effects" id={helpId}>
                      {describeEffects(change)}
                      {endsRun
                        ? <b className="decision-risk">{translate('Ends the run')}</b>
                        : connects && <b className="decision-social">{translate('Builds connections')}</b>}
                    </small>
                  )}
                </span>
              </button>
            )
          })}

        <button
          type="button"
          onClick={showNext ? onNext : undefined}
          className="relative mt-1 h-[50px] w-full cursor-pointer transition hover:scale-[1.01] active:scale-[0.985]"
          style={{ background: 'none', border: 'none', padding: 0, visibility: showNext ? 'visible' : 'hidden' }}
        >
          <LocalizedImage
            src={availableTasks}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 h-full w-full brightness-[0.9] saturate-[1.15]"
            style={{ objectFit: 'fill' }}
          />
          <span className="relative flex h-full items-center justify-center font-serif text-lg font-bold text-desk-dark">
            {translate(isLastTask ? 'View Summary' : 'Next Task')}
          </span>
        </button>
      </div>
    </section>
  )
}
