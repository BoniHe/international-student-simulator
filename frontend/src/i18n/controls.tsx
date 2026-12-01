import type { ImgHTMLAttributes } from 'react'
import { useLanguage, setLanguage, translate } from './state'

const imageLabels = new Set([
  'International Student Simulator',
  'Start Game',
  'About Us',
  'Sign In',
  'Sign Out',
  'Select',
  'Back to Home',
  'Back to Ending Result',
  'View Achievements',
  'Ending Collection',
  'Replay Journey',
  'Replay',
  'Ranking List',
  'View Ending',
  'Next Quarter',
  'Summary Title',
  'Start Month',
  'Tip',
  'Study',
  'Health',
  'Wealth',
  'Crown',
  'Entertainment',
  'Social',
])
export function LocalizedImage({
  alt = '',
  className = '',
  style,
  ...props
}: ImgHTMLAttributes<HTMLImageElement>) {
  const lang = useLanguage()
  if (lang === 'zh' && imageLabels.has(alt)) {
    return (
      <span
        role="img"
        aria-label={translate(alt)}
        className={`localized-art-label ${className}`}
        style={style}
      >
        {translate(alt)}
      </span>
    )
  }
  return <img {...props} alt={translate(alt)} className={className} style={style} />
}

export function LanguageSwitch() {
  const lang = useLanguage()
  return (
    <div className="language-switch" role="group" aria-label="Language / 语言">
      <button
        type="button"
        lang="en"
        aria-pressed={lang === 'en'}
        onClick={() => setLanguage('en')}
      >
        EN
      </button>
      <button
        type="button"
        lang="zh-CN"
        aria-pressed={lang === 'zh'}
        onClick={() => setLanguage('zh')}
      >
        中文
      </button>
    </div>
  )
}
