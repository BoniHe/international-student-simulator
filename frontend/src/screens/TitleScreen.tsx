import { translate as t, useLanguage } from '../i18n/locale'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import type { AppDispatch, RootState } from '../store'
import { resetGame } from '../slices/gameSlice'
import { logout } from '../slices/authSlice'
import { student } from '../assets/gamebegin'
import { AboutModal } from '../components/TitleScreen/AboutModal'
import { MainButtons } from '../components/TitleScreen/MainButtons'
import { SettingsModal } from '../components/TitleScreen/SettingsModal'
import { useMusicContext } from '../contexts/MusicContext'
import { usePreloadImages } from '../utils/preloadImages'
import { CHARACTER_SELECT_PRELOAD_IMAGES } from '../assets/CharacterSelect'
import { API_BASE_URL } from '../utils/request'

export function TitleScreen() {
  const language = useLanguage()
  const navigate = useNavigate()
  const dispatch = useDispatch<AppDispatch>()
  const { musicEnabled, setMusicEnabled, sfxEnabled, setSfxEnabled } = useMusicContext()
  const auth = useSelector((state: RootState) => state.auth)
  const [showAboutModal, setShowAboutModal] = useState(false)
  const [showSettingsModal, setShowSettingsModal] = useState(false)

  usePreloadImages(CHARACTER_SELECT_PRELOAD_IMAGES)

  useEffect(() => {
    fetch(`${API_BASE_URL}/game/events?quarter=1`, { method: 'HEAD' }).catch(() => {})
  }, [])

  return (
    <main className="sim-home">
      <header className="sim-topbar">
        <div className="sim-wordmark">
          <span aria-hidden="true" className="sim-mark">
            ✦
          </span>
          {t('Campus Journal')}
        </div>
        <button
          type="button"
          className="sim-quiet-button"
          onClick={() => setShowSettingsModal(true)}
        >
          {t('Settings')}
        </button>
      </header>

      <section className="sim-hero">
        <div className="sim-hero-copy">
          <h1>
            {language === 'zh' ? (
              <>
                留学生<span>模拟器</span>
              </>
            ) : (
              <>
                International<span>Student Simulator</span>
              </>
            )}
          </h1>
          <p className="sim-hero-intro">
            {t('Plan each quarter, make tough choices, and see where student life takes you.')}
          </p>
          <MainButtons
            onStart={() => {
              dispatch(resetGame())
              navigate('/characters')
            }}
            onAbout={() => setShowAboutModal(true)}
            onLogout={() => {
              dispatch(logout())
              dispatch(resetGame())
            }}
            isLoggedIn={!!auth.token}
          />
          {auth.token && (
            <p className="sim-welcome">
              {t('Welcome, ')}
              {auth.username || t('Player')}
            </p>
          )}
        </div>
        <figure className="sim-hero-art">
          <img src={student} alt={t('Students working side by side')} />
        </figure>
      </section>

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
