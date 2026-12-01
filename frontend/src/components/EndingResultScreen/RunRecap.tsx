import { useId, useRef } from 'react'
import { journalHighlights, type RunDecision } from '../../game/runJournal'
import { translate as t, useLanguage } from '../../i18n/locale'
import { describeEffects } from '../TaskInteractionScreen/effects'

export function RunRecap({
  decisions,
  socialEnding,
}: {
  decisions: readonly RunDecision[]
  socialEnding: boolean
}) {
  useLanguage()
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const highlights = journalHighlights(decisions, socialEnding)

  if (!highlights.length) return null

  return (
    <div className="run-recap">
      <button type="button" className="run-recap-open" onClick={() => dialog.current?.showModal()}>
        {t('Review Key Decisions')}
      </button>
      <dialog ref={dialog} className="run-recap-dialog" aria-labelledby={titleId}>
        <div className="run-recap-header">
          <h2 id={titleId}>{t('Key Decisions This Run')}</h2>
          <form method="dialog">
            <button type="submit">{t('Close')}</button>
          </form>
        </div>
        {socialEnding && (
          <p>
            {t(
              'You made time for people in more than one quarter, and your health still led the way.',
            )}
          </p>
        )}
        <ol className="run-recap-list">
          {highlights.map(({ quarter, taskId, taskTitle, choiceLabel, change, endsRun }) => (
            <li key={`${quarter}-${taskId}`}>
              <div className="run-recap-quarter">{t(`Quarter ${quarter}`)}</div>
              <div>
                <h3>{t(taskTitle)}</h3>
                <p>{t(choiceLabel)}</p>
                <small>
                  {describeEffects({
                    intelligence: change.intelligence,
                    health: change.health,
                    money: change.wealth,
                  })}
                </small>
                {endsRun && <small className="decision-risk">{t('Ends the run')}</small>}
              </div>
            </li>
          ))}
        </ol>
      </dialog>
    </div>
  )
}
