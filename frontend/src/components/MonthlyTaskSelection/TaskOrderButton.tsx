import { translate as t, useLanguage } from '../../i18n/locale'

export function TaskOrderButton({
  name,
  disabled,
  onMove,
}: {
  name: string
  disabled: boolean
  onMove: () => void
}) {
  useLanguage()
  return (
    <button
      className="plan-move-earlier"
      type="button"
      disabled={disabled}
      onClick={onMove}
      title={t('Move one place earlier')}
      aria-label={`${t('Move one place earlier')}: ${t(name)}`}
    >
      ↑
    </button>
  )
}
