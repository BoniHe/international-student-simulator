import { useRef, useState } from 'react'
import { useDispatch } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { translate as t, useLanguage } from '../i18n/locale'
import { characters, type Character } from '../components/CharacterSelectScreen/constants'
import { MONTHLY_TASK_PRELOAD_IMAGES } from '../components/MonthlyTaskSelection/images'
import { SettingsModal } from '../components/TitleScreen/SettingsModal'
import { useMusicContext } from '../contexts/MusicContext'
import { selectCharacter } from '../slices/gameSlice'
import { usePreloadImages } from '../utils/preloadImages'
import { getRoleAbility } from '../game/roleAbilities'
import type { AppDispatch } from '../store'
import taskBg from '../assets/CommonImage/common-background.png'

const attributes = [
  { key: 'intelligence', label: 'Intelligence' },
  { key: 'health', label: 'Health' },
  { key: 'wealth', label: 'Wealth' },
] as const

export function CharacterSelectScreen() {
  useLanguage()
  const navigate = useNavigate()
  const dispatch = useDispatch<AppDispatch>()
  const cards = useRef<HTMLDivElement>(null)
  const { musicEnabled, setMusicEnabled, sfxEnabled, setSfxEnabled } = useMusicContext()
  const [showSettings, setShowSettings] = useState(false)
  usePreloadImages([taskBg, ...MONTHLY_TASK_PRELOAD_IMAGES])

  function chooseCharacter(character: Character) {
    dispatch(selectCharacter(character))
    navigate('/monthly-task-selection')
  }

  function scrollCharacters(direction: -1 | 1) {
    const list = cards.current
    if (!list) return
    const firstCard = list.firstElementChild
    const cardWidth = firstCard?.getBoundingClientRect().width || list.clientWidth
    list.scrollBy({ left: direction * (cardWidth + 12), behavior: 'smooth' })
  }

  return (
    <main className="sim-characters">
      <header className="sim-topbar">
        <button type="button" className="sim-quiet-button" onClick={() => navigate('/')}>
          <span aria-hidden="true">←</span> {t('Back to Home')}
        </button>
        <button type="button" className="sim-quiet-button" onClick={() => setShowSettings(true)}>
          {t('Settings')}
        </button>
      </header>
      <section className="sim-roster" aria-labelledby="character-heading">
        <div className="sim-roster-heading">
          <div>
            <h1 id="character-heading">{t('Choose Your Character')}</h1>
            <p>{t('Each character has one ability to use during the run.')}</p>
          </div>
          <div className="sim-roster-controls">
            <button
              type="button"
              className="sim-quiet-button"
              aria-label={t('Scroll left')}
              onClick={() => scrollCharacters(-1)}
            >
              ←
            </button>
            <button
              type="button"
              className="sim-quiet-button"
              aria-label={t('Scroll right')}
              onClick={() => scrollCharacters(1)}
            >
              →
            </button>
          </div>
        </div>
        <div className="sim-card-list" ref={cards}>
          {characters.map((character) => {
            const ability = getRoleAbility(character.id)
            return (
              <article className="sim-character-card" key={character.id}>
                <div className="sim-character-art">
                  <img src={character.icon} alt="" />
                </div>
                <div className="sim-character-details">
                  <p className="sim-character-route">{t(character.subtitle)}</p>
                  <h2>{t(character.title)}</h2>
                  <p className="sim-character-description">{t(character.description)}</p>
                </div>
                <div className="sim-character-data">
                  {ability && (
                    <p className="sim-character-ability">
                      <strong>{t(ability.title)}</strong>
                      <span>{t(ability.description)}</span>
                    </p>
                  )}
                  <dl className="sim-character-stats">
                    {attributes.map(({ key, label }) => (
                      <div key={key}>
                        <dt>{t(label)}</dt>
                        <dd>
                          {character.stats[key]}
                          <span aria-hidden="true"> / 10</span>
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
                <button
                  className="sim-character-select"
                  type="button"
                  aria-label={t(`Select ${character.title}`)}
                  onClick={() => chooseCharacter(character)}
                >
                  {t('Select')} <span aria-hidden="true">→</span>
                </button>
              </article>
            )
          })}
        </div>
      </section>
      {showSettings && (
        <SettingsModal
          musicEnabled={musicEnabled}
          sfxEnabled={sfxEnabled}
          onMusicToggle={setMusicEnabled}
          onSfxToggle={setSfxEnabled}
          onClose={() => setShowSettings(false)}
        />
      )}
    </main>
  )
}
