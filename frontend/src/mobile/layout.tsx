import { useEffect, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { translate as t, useLanguage, LanguageSwitch } from '../i18n/locale'

export function DeviceShell({ children }: { children: ReactNode }) {
  const lang = useLanguage()
  const [portrait, setPortrait] = useState(false)
  useEffect(() => {
    const query = window.matchMedia(
      '(max-width: 1000px) and (orientation: portrait) and (pointer: coarse)',
    )
    const update = () => setPortrait(query.matches)
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])
  useEffect(() => {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en'
    document.title = lang === 'zh' ? '留学生模拟器' : 'International Student Simulator'
  }, [lang])
  return (
    <>
      <div className="game-surface" inert={portrait} aria-hidden={portrait || undefined}>
        {children}
      </div>
      <LanguageSwitch />
      {portrait && (
        <div className="rotate-notice" role="status">
          <span aria-hidden="true" className="rotate-device">
            ↻ ▯
          </span>
          <h1>{lang === 'zh' ? '横过来，开启留学生活' : 'Turn your phone to play'}</h1>
          <p>
            {lang === 'zh'
              ? '请将手机旋转为横屏。若画面没有旋转，请关闭手机的方向锁定。'
              : 'Rotate to landscape. If the screen does not rotate, turn off your phone’s orientation lock.'}
          </p>
          <p>
            {lang === 'zh'
              ? '旋转不会重置当前游戏。'
              : 'Rotating keeps your current game in progress.'}
          </p>
        </div>
      )}
    </>
  )
}

export function MobileFrame({
  title,
  children,
  onSettings,
  actions,
  theme,
}: {
  title: string
  children: ReactNode
  onSettings?: () => void
  actions?: ReactNode
  theme?: string
}) {
  useLanguage()
  const navigate = useNavigate()
  return (
    <main className={theme ? `mobile-shell ${theme}` : 'mobile-shell'}>
      <header className="mobile-header">
        <button type="button" onClick={() => navigate('/')} aria-label={t('Back to Home')}>
          ← {t('Back to Home')}
        </button>
        <h1>{t(title)}</h1>
        {actions}
        {onSettings && (
          <button type="button" onClick={onSettings}>
            {t('Settings')}
          </button>
        )}
      </header>
      <div className="mobile-body">{children}</div>
    </main>
  )
}
export function MobileStats({
  intelligence,
  health,
  wealth,
}: {
  intelligence: number
  health: number
  wealth: number
}) {
  useLanguage()
  return (
    <div className="mobile-stats" aria-label={t('Attribute Levels')}>
      <span>
        ✦ {t('Intelligence')} <b>{intelligence}</b>
      </span>
      <span>
        ♥ {t('Health')} <b>{health}</b>
      </span>
      <span>
        ◆ {t('Wealth')} <b>{wealth}</b>
      </span>
    </div>
  )
}
