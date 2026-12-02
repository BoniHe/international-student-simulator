import { translate, useLanguage } from '../i18n/locale'
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import type { AppDispatch, RootState } from '../store'
import { resetGame } from '../slices/gameSlice'
import { logout } from '../slices/authSlice'

import openingArt from '../assets/Entry/campus-first-day.webp'
import '../entry.css'
import { AboutModal } from '../components/TitleScreen/AboutModal'
import { MainButtons } from '../components/TitleScreen/MainButtons'
import { SettingsModal } from '../components/TitleScreen/SettingsModal'

import { useMusicContext } from '../contexts/MusicContext'
import { API_BASE_URL } from '../utils/request'

export function TitleScreen() {
  useLanguage()
  const navigate = useNavigate()
  const dispatch = useDispatch<AppDispatch>()
  const { musicEnabled, setMusicEnabled, sfxEnabled, setSfxEnabled } = useMusicContext()
  const auth = useSelector((s: RootState) => s.auth)
  const [showAboutModal, setShowAboutModal] = useState(false)
  const [showSettingsModal, setShowSettingsModal] = useState(false)

  // HEAD ping to wake Render's free-tier backend before user reaches task selection
  useEffect(() => {
    fetch(`${API_BASE_URL}/game/events?quarter=1`, { method: 'HEAD' }).catch(() => {})
  }, [])

  function handleLogout() {
    dispatch(logout())
    dispatch(resetGame())
  }

  return (
    <main className="entry-screen entry-title">
      <div className="entry-page">
        <header className="entry-toolbar">
          <button
            type="button"
            className="entry-button entry-button--small"
            onClick={() => setShowSettingsModal(true)}
          >
            {translate('Settings')}
          </button>
        </header>

        <section className="entry-hero">
          <div className="entry-hero-copy">
            <h1>{translate('International Student Simulator')}</h1>
            <p className="entry-intro">
              {translate(
                'Four quarters abroad. Balance study, health, and money. Your choices shape how the year ends.',
              )}
            </p>
            {auth.token && (
              <p className="entry-welcome">
                {translate('Welcome, ')}
                {auth.username || translate('Player')}
              </p>
            )}
            <MainButtons
              onStart={() => {
                dispatch(resetGame())
                navigate('/characters')
              }}
              onAbout={() => setShowAboutModal(true)}
              onLogout={handleLogout}
              isLoggedIn={!!auth.token}
            />
          </div>

          <figure className="entry-hero-art">
            <img src={openingArt} alt="" fetchPriority="high" />
          </figure>
        </section>
      </div>

      {showAboutModal && <AboutModal onClose={() => setShowAboutModal(false)} />}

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
