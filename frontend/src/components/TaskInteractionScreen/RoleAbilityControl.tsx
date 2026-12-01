import { useId, useRef } from 'react'
import { translate as t, useLanguage } from '../../i18n/locale'
import { getRoleAbility, previewRoleAbility } from '../../game/roleAbilities'
import { describeEffects, type TaskStats } from './effects'

interface Props {
  characterId?: string
  current: TaskStats
  used: boolean
  betweenChoices: boolean
  onUse: () => void
}

export function RoleAbilityControl({ characterId, current, used, betweenChoices, onUse }: Props) {
  useLanguage()
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const ability = getRoleAbility(characterId)
  if (!ability) return null

  const { change, error } = previewRoleAbility(ability, current)
  const notice = used
    ? 'Ability already used this run'
    : !betweenChoices
      ? 'Use your ability before choosing a task response.'
      : error

  return (
    <>
      <button
        className="role-ability-trigger"
        type="button"
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
      >
        {t('Role Ability')}
        <span>{t(used ? 'Used' : 'Available once')}</span>
      </button>
      <dialog
        ref={dialog}
        className="run-recap-dialog role-ability-dialog"
        aria-labelledby={titleId}
      >
        <div className="run-recap-header">
          <h2 id={titleId}>{t(ability.title)}</h2>
          <form method="dialog">
            <button type="submit">{t('Close')}</button>
          </form>
        </div>
        <p>{t(ability.description)}</p>
        {notice ? (
          <p className="role-ability-notice">{t(notice)}</p>
        ) : (
          <p className="role-ability-notice">{describeEffects(change)}</p>
        )}
        <button
          type="button"
          className="role-ability-use"
          disabled={notice !== null}
          onClick={() => {
            onUse()
            dialog.current?.close()
          }}
        >
          {t('Use Ability')}
        </button>
      </dialog>
    </>
  )
}
