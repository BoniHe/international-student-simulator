import { useState } from 'react'
import { useDispatch } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { characters, type Character } from '../components/CharacterSelectScreen/constants'
import { SettingsModal } from '../components/TitleScreen/SettingsModal'
import { getRoleAbility } from '../game/roleAbilities'
import { useMusicContext } from '../contexts/MusicContext'
import { translate, useLanguage } from '../i18n/locale'
import { selectCharacter } from '../slices/gameSlice'
import type { AppDispatch } from '../store'
import '../entry.css'

const portraits = import.meta.glob<string>('../assets/Entry/*.webp', {
  eager: true,
  import: 'default',
  query: '?url',
})

function portraitFor(character: Character) {
  return portraits[`../assets/Entry/${character.id}.webp`] ?? character.icon
}

const attributes = [
  { key: 'intelligence', label: 'Intelligence', symbol: '✦' },
  { key: 'health', label: 'Health', symbol: '♥' },
  { key: 'wealth', label: 'Wealth', symbol: '◆' },
] as const

export function CharacterSelectScreen() {
  useLanguage()
  const navigate = useNavigate()
  const dispatch = useDispatch<AppDispatch>()
  const { musicEnabled, setMusicEnabled, sfxEnabled, setSfxEnabled } = useMusicContext()
  const [activeCharacter, setActiveCharacter] = useState(characters[0])
  const [showSettingsModal, setShowSettingsModal] = useState(false)

  const ability = getRoleAbility(activeCharacter.id)

  function chooseCharacter(character: Character) {
    dispatch(selectCharacter(character))
    navigate('/monthly-task-selection')
  }

  return (
    <main className="entry-screen entry-character-screen">
      <div className="entry-page">
        <header className="entry-toolbar">
          <button
            type="button"
            className="entry-button entry-button--small"
            onClick={() => navigate('/')}
          >
            <span aria-hidden="true">←</span> {translate('Back to Home')}
          </button>
          <button
            type="button"
            className="entry-button entry-button--small"
            onClick={() => setShowSettingsModal(true)}
          >
            {translate('Settings')}
          </button>
        </header>

        <section className="entry-character-sheet">
          <div className="entry-character-roster">
            <h1>{translate('Choose Your Character')}</h1>
            <p>{translate('Each character starts with different attribute levels.')}</p>
            <div
              className="entry-roster-grid"
              role="group"
              aria-label={translate('Character list')}
            >
              {characters.map((character) => (
                <button
                  type="button"
                  key={character.id}
                  className="entry-roster-card"
                  aria-pressed={activeCharacter.id === character.id}
                  aria-controls="entry-character-preview"
                  onClick={() => setActiveCharacter(character)}
                >
                  <img src={portraitFor(character)} alt="" />
                  <span>{translate(character.title)}</span>
                </button>
              ))}
            </div>
          </div>

          <section
            id="entry-character-preview"
            className="entry-character-detail"
            aria-label={translate('Character profile')}
          >
            <div className="entry-character-portrait">
              <img src={portraitFor(activeCharacter)} alt="" />
            </div>
            <div className="entry-character-info">
              <h2>{translate(activeCharacter.title)}</h2>
              <p className="entry-character-description">
                {translate(activeCharacter.description)}
              </p>
              {ability && (
                <p className="entry-ability">
                  <strong>{translate(ability.title)}</strong>
                  <span>{translate(ability.description)}</span>
                </p>
              )}
              <ul className="entry-attributes" aria-label={translate('Attribute Levels')}>
                {attributes.map(({ key, label, symbol }) => {
                  const value = activeCharacter.stats[key]
                  return (
                    <li key={key} data-attribute={key}>
                      <span aria-hidden="true" className="entry-attribute-icon">
                        {symbol}
                      </span>
                      <span className="entry-attribute-name">{translate(label)}</span>
                      <meter
                        className="entry-attribute-meter"
                        min={0}
                        max={10}
                        value={value}
                        aria-label={translate(label)}
                      />
                      <strong>
                        {value}
                        <span className="sr-only"> / 10</span>
                      </strong>
                    </li>
                  )
                })}
              </ul>
              <button
                type="button"
                className="entry-button entry-button--primary entry-character-confirm"
                aria-label={translate(`Select ${activeCharacter.title}`)}
                onClick={() => chooseCharacter(activeCharacter)}
              >
                {translate('Start Game')} <span aria-hidden="true">→</span>
              </button>
            </div>
          </section>
        </section>
      </div>

      {showSettingsModal && (
        <SettingsModal
          musicEnabled={musicEnabled}
          sfxEnabled={sfxEnabled}
          onMusicToggle={setMusicEnabled}
          onSfxToggle={setSfxEnabled}
          onClose={() => setShowSettingsModal(false)}
        />
      )}
    </main>
  )
}
