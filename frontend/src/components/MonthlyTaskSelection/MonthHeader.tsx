import { translate, useLanguage, LocalizedImage } from '../../i18n/locale'
import { quarterTitle } from './images'

// quarter-title.png: 1448×1086 (4:3). Displayed at 480×72px with objectFit:cover —
// no distortion, crops to show the center band of the illustrated header.

interface Props {
  quarter: number
}

export function MonthHeader({ quarter }: Props) {
  useLanguage()
  const quartersLeft = 4 - quarter
  return (
    <div className="relative shrink-0" style={{ width: '920px', height: '100px' }}>
      <LocalizedImage
        src={quarterTitle}
        alt="Current Quarter"
        className="absolute inset-0 h-full w-full"
        style={{ width: 'auto', height: 'auto' }}
      />
      <div
        className="relative flex h-full flex-col items-center justify-center gap-1"
        style={{ paddingTop: 36 }}
      >
        <p
          className="font-serif font-bold text-desk-dark drop-shadow"
          style={{ fontSize: 'xxx-large' }}
        >
          {translate('Current Quarter ')}
          {translate(quarter)}
        </p>
        <p
          className="font-serif font-bold text-desk-dark drop-shadow"
          style={{ fontSize: 'large' }}
        >
          {translate(
            `Graduation in ${quartersLeft} ${quartersLeft === 1 ? 'quarter' : 'quarters'}`,
          )}
        </p>
      </div>
    </div>
  )
}
