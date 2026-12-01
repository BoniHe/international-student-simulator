import { translate as t, useLanguage } from '../../i18n/locale'
import { CategoryPanel } from './CategoryPanel'
import { TaskOrderButton } from './TaskOrderButton'
import { MAX_PLAYER_SELECTIONS, type Category, type Task } from './types'

interface Props {
  category: Category
  onCategoryChange: (category: Category) => void
  tasks: Task[]
  selectedTasks: (Task | undefined)[]
  selectedCount: number
  loading: boolean
  committing: boolean
  onMoveEarlier: (id: string) => void
  onToggle: (id: string) => void
  onConfirm: () => void
}

export function CompactTaskPlanner({
  category,
  onCategoryChange,
  tasks,
  selectedTasks,
  selectedCount,
  loading,
  committing,
  onMoveEarlier,
  onToggle,
  onConfirm,
}: Props) {
  useLanguage()
  const isFull = selectedCount >= MAX_PLAYER_SELECTIONS

  return (
    <div className="journal-planner">
      <section className="journal-task-browser" aria-labelledby="journal-available-heading">
        <CategoryPanel active={category} onSelect={onCategoryChange} compact />
        <h2 id="journal-available-heading">{t('Available Tasks')}</h2>
        <div className="journal-task-grid" aria-busy={loading}>
          {loading ? (
            <p role="status">{t('Loading tasks…')}</p>
          ) : (
            tasks.map((task) => (
              <button
                className="journal-task-card"
                type="button"
                key={task.id}
                disabled={isFull || committing}
                data-sfx="task-select"
                onClick={() => onToggle(task.id)}
              >
                <img src={task.illustration} alt="" />
                <span>
                  {task.storyTask && <small className="story-task-label">{t('Story Task')}</small>}
                  {t(task.name)}
                </span>
                <span className="journal-card-add" aria-hidden="true">
                  +
                </span>
              </button>
            ))
          )}
        </div>
      </section>

      <section className="journal-plan" aria-labelledby="journal-plan-heading">
        <div className="journal-plan-heading">
          <h2 id="journal-plan-heading">{t('Selected This Quarter')}</h2>
          <span aria-live="polite">
            {selectedCount} / {MAX_PLAYER_SELECTIONS}
          </span>
        </div>
        <ol className="journal-plan-slots">
          {Array.from({ length: MAX_PLAYER_SELECTIONS }, (_, index) => {
            const task = selectedTasks[index]
            return (
              <li key={task?.id ?? `empty-${index}`}>
                {task ? (
                  <div className="plan-order-row">
                    <button
                      className="journal-plan-entry"
                      type="button"
                      disabled={committing}
                      aria-label={t(`Remove ${task.name}`)}
                      onClick={() => onToggle(task.id)}
                    >
                      <img src={task.illustration} alt="" />
                      <span>{t(task.name)}</span>
                      <span aria-hidden="true">×</span>
                    </button>
                    <TaskOrderButton
                      name={task.name}
                      disabled={index === 0 || committing}
                      onMove={() => onMoveEarlier(task.id)}
                    />
                  </div>
                ) : (
                  <div className="journal-plan-empty">
                    <span className="journal-slot-number" aria-hidden="true">
                      {index + 1}
                    </span>
                    {t('— Pending —')}
                  </div>
                )}
              </li>
            )
          })}
        </ol>
        <button
          type="button"
          className="journal-confirm"
          disabled={!isFull || committing}
          onClick={onConfirm}
        >
          {t(committing ? 'Starting the quarter…' : 'Start Month')}{' '}
          <span aria-hidden="true">→</span>
        </button>
      </section>
    </div>
  )
}
