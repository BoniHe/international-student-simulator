import { useCompactLayout } from '../mobile/useCompactLayout'
import { translate, useLanguage, LocalizedImage } from '../i18n/locale'
import { MobileFrame } from '../mobile/layout'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'

import {
  buttonBack,
  endingBg,
  endingReplayButton,
  endingTitleBanner,
} from '../assets/EndingCollection'
import {
  AchievementModal,
  EndingCard,
  ProgressPanel,
  STAGE_HEIGHT,
  STAGE_WIDTH,
  StatusStateView,
  useResponsiveStageScale,
  type BackendEndingItem,
  type EndingsApiResponse,
  type LatestGameResultResponse,
} from '../components/EndingCollectionScreen'
import { SettingsModal } from '../components/TitleScreen/SettingsModal'
import { endingBgm, useMusicContext } from '../contexts/MusicContext'
import { fetchAchievements } from '../api/achievements'
import { get } from '../utils/request'
import type { RootState } from '../store'
import settingImg from '../assets/CommonImage/setting.png'

type UserAchievementsResponse = {
  achievements: string[]
}

const FALLBACK_ACHIEVEMENT_TOTAL = 32

export function EndingCollectionScreen() {
  useLanguage()
  const compact = useCompactLayout()
  const navigate = useNavigate()
  const { scale: stageScale } = useResponsiveStageScale()
  const reduxEarnedAchievements = useSelector((s: RootState) => s.game.earnedAchievements)
  const localResults = useSelector((s: RootState) => s.gameHistory.records)
  const auth = useSelector((s: RootState) => s.auth)
  const latestLocalResult = localResults[localResults.length - 1] ?? null
  const { musicEnabled, setMusicEnabled, sfxEnabled, setSfxEnabled, setCustomBgm } = useMusicContext()

  useEffect(() => {
    setCustomBgm(endingBgm)
    return () => setCustomBgm(null)
  }, [setCustomBgm])

  const [showAchievements, setShowAchievements] = useState(false)
  const [showSettingsModal, setShowSettingsModal] = useState(false)
  const [endings, setEndings] = useState<BackendEndingItem[]>([])
  const [latestEndingId, setLatestEndingId] = useState<string | null>(null)
  const [latestAchievements, setLatestAchievements] = useState<string[]>([])
  const [storedAchievements, setStoredAchievements] = useState<string[]>([])
  const [achievementTotal, setAchievementTotal] = useState(FALLBACK_ACHIEVEMENT_TOTAL)
  const [validAchievementKeys, setValidAchievementKeys] = useState<Set<string> | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function fetchEndings() {
      try {
        setLoading(true)
        setError('')

        const guestUnlockedEndingIds = new Set(
          auth.token ? [] : localResults.map((record) => record.endingId),
        )

        const result = await get<EndingsApiResponse>('/endings')
        fetchAchievements()
          .then((achievements) => {
            setAchievementTotal(achievements.length)
            setValidAchievementKeys(new Set(achievements.map((achievement) => achievement.achievementKey)))
          })
          .catch(() => {
            setAchievementTotal(FALLBACK_ACHIEVEMENT_TOTAL)
            setValidAchievementKeys(null)
          })

        if (!result.success) {
          throw new Error(result.message || 'Failed to load endings')
        }

        let currentEndingId: string | null = latestLocalResult?.endingId ?? null
        let currentAchievements: string[] = latestLocalResult?.achievements ?? []

        if (!currentEndingId && auth.token) {
          try {
            const latest = await get<LatestGameResultResponse>('/game/result/latest')
            currentEndingId = latest.data.endingId
            currentAchievements = latest.data.achievements ?? []
          } catch {
            // No saved result yet; keep the full collection locked as returned by backend.
          }
        }

        setLatestEndingId(currentEndingId)
        setLatestAchievements(currentAchievements)

        if (auth.token) {
          try {
            const me = await get<UserAchievementsResponse>('/user/me')
            setStoredAchievements(me.achievements ?? [])
          } catch {
            setStoredAchievements([])
          }
        } else {
          setStoredAchievements([])
        }

        setEndings(
          result.data.map((ending) =>
            ending.endingId === currentEndingId || guestUnlockedEndingIds.has(ending.endingId)
              ? { ...ending, status: 'Unlocked' as const }
              : ending,
          ),
        )
      } catch (err) {
        console.error(err)
        setError('Failed to load ending collection from backend.')
      } finally {
        setLoading(false)
      }
    }

    fetchEndings()
  }, [latestLocalResult, localResults])

  const unlockedCount = useMemo(() => {
    return endings.filter((ending) => ending.status === 'Unlocked').length
  }, [endings])

  const lockedCount = endings.length - unlockedCount

  const progressPercent =
    endings.length === 0 ? 0 : Math.round((unlockedCount / endings.length) * 100)
  const playerName = auth.username || 'Guest'
  const earnedAchievementKeys = useMemo(
    () => {
      const hasLoggedInUser = Boolean(auth.token)
      const guestAchievements = hasLoggedInUser
        ? []
        : localResults.flatMap((record) => record.achievements)

      const mergedKeys = Array.from(new Set([
        ...reduxEarnedAchievements,
        ...latestAchievements,
        ...storedAchievements,
        ...guestAchievements,
      ]))

      if (!validAchievementKeys) return mergedKeys
      return mergedKeys.filter((key) => validAchievementKeys.has(key))
    },
    [reduxEarnedAchievements, latestAchievements, storedAchievements, localResults, validAchievementKeys],
  )
  const handleBackToResult = () => {
    navigate('/ending-result', {
      state: latestLocalResult
        ? {
            recordedResultId: latestLocalResult.id,
          }
        : undefined,
    })
  }

  if (loading) {
    return (
      <StatusStateView
        title={translate("Loading ending collection...")}
        description="Connecting to backend server."
      />
    )
  }

  if (error) {
    return (
      <StatusStateView
        title={translate("Failed to load data")}
        description={error}
        extra={
          <>
            <p className="mt-3 text-[14px] leading-[1.6] text-[#7a5030]">{translate("Please make sure your backend is running and reachable at the configured API URL:")}<br />
              <span className="font-bold">{translate("/api/endings")}</span>
            </p>

            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 rounded-full border-2 border-[#8a5a32] bg-[#d9b16f] px-6 py-2 text-[14px] font-bold text-[#5c3318] transition hover:scale-105 active:scale-95 cursor-pointer"
            >{translate("Try Again")}</button>
          </>
        }
      />
    )
  }

  if (compact) return <MobileFrame title={translate("Ending Collection")} onSettings={() => setShowSettingsModal(true)} actions={<button type="button" onClick={() => setShowAchievements(true)}>{translate("View Achievements")}</button>}>
    {latestLocalResult && (
      <button type="button" onClick={handleBackToResult}>{translate('Back to Ending Result')}</button>
    )}
    <p className="mobile-collection-progress">{translate("Unlocked ")}{translate(unlockedCount)} / {translate(endings.length)}{translate(" · Achievements Collected ")}{translate(earnedAchievementKeys.length)} / {translate(achievementTotal)}</p>
    <div className="mobile-endings">{endings.map(ending => <article key={ending.endingId}><span>{translate(ending.status)}</span><h2>{translate(ending.title)}</h2>{ending.status === 'Unlocked' && <p>{translate(ending.description)}</p>}</article>)}</div>
    {showAchievements && <AchievementModal earnedKeys={earnedAchievementKeys} onClose={() => setShowAchievements(false)} />}
    {showSettingsModal && <SettingsModal musicEnabled={musicEnabled} sfxEnabled={sfxEnabled} onMusicToggle={setMusicEnabled} onSfxToggle={setSfxEnabled} onClose={() => setShowSettingsModal(false)} />}
  </MobileFrame>
  return (
    <main className="h-svh w-full touch-pan-y overflow-y-auto overflow-x-hidden overscroll-y-none bg-[#4b2f1e] font-serif text-[#5a3218] [scrollbar-gutter:stable] [-webkit-overflow-scrolling:auto]">
      {/*
        Single-background stage:
        - The stage background scales like cover and fills the viewport
        - The overlay controls scale with that same stage
        - The page scrolls when the covered stage is taller than the viewport
      */}
      <div
        className="relative"
        style={{
          width: `${STAGE_WIDTH * stageScale}px`,
          height: `${STAGE_HEIGHT * stageScale}px`,
          minHeight: '100svh',
          marginLeft: '50%',
          transform: 'translateX(-50%)',
          backgroundImage: `url(${endingBg})`,
          backgroundSize: '100% 100%',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
        }}
      >
        <div
          className="absolute left-0 top-0"
          style={{
            width: `${STAGE_WIDTH}px`,
            height: `${STAGE_HEIGHT}px`,
            transform: `translateZ(0) scale(${stageScale})`,
            transformOrigin: 'top left',
            willChange: 'transform',
            backfaceVisibility: 'hidden',
          }}
        >
          {/* Back */}
          <button
            type="button"
            onClick={handleBackToResult}
            className="absolute left-[100px] top-[10px] z-30 w-[210px] cursor-pointer"
            aria-label={translate("Back to Ending Result")}
          >
            <LocalizedImage src={buttonBack} alt="Back to Ending Result" className="w-full" />
          </button>

          {/* Title Banner */}
          <div className="absolute left-1/2 top-[40px] z-20 w-[850px] -translate-x-1/2">
            <LocalizedImage
              src={endingTitleBanner}
              alt="Ending Collection"
              className="w-full object-contain drop-shadow-[0_8px_14px_rgba(72,41,17,0.22)]"
            />
          </div>

          <ProgressPanel
            playerName={playerName}
            unlockedCount={unlockedCount}
            totalCount={endings.length}
            lockedCount={lockedCount}
            achievementCount={earnedAchievementKeys.length}
            achievementTotal={achievementTotal}
            progressPercent={progressPercent}
            onViewAchievements={() => setShowAchievements(true)}
          />

          {/* Ending Cards Area */}
          <section className="absolute left-1/2 top-[360px] z-20 w-[1080px] -translate-x-1/2">
            <div className="grid grid-cols-4 justify-items-center gap-x-[0px] gap-y-[0px]">
              {endings.map((ending) => (
                <EndingCard
                  key={ending.endingId}
                  ending={ending}
                  isCurrent={ending.endingId === latestEndingId}
                />
              ))}
            </div>
          </section>

          {/* Bottom Message */}
          <div className="absolute bottom-[-10px] left-1/2 z-20 w-[560px] -translate-x-1/2 rounded-[14px] border border-[#c89b61] bg-[#f2dfb5]/90 px-10 py-4 text-center text-[19px] italic leading-[1.35] text-[#7b5433] shadow-sm">{translate("Not every ending is a failure.")}<br />{translate("Some are just a different kind of success.")}</div>

          {/* Replay Journey */}
          <button
            type="button"
            onClick={() => navigate('/characters')}
            className="absolute bottom-[20px] right-[230px] z-30 w-[200px] cursor-pointer"
            aria-label={translate("Replay Journey")}
          >
            <LocalizedImage src={endingReplayButton} alt="Replay Journey" className="w-full" />
          </button>
        </div>
      </div>

      {showAchievements && (
        <AchievementModal
          earnedKeys={earnedAchievementKeys}
          onClose={() => setShowAchievements(false)}
        />
      )}

      <button
        type="button"
        onClick={() => setShowSettingsModal(true)}
        className="fixed bottom-[2vh] right-[2vw] z-30 w-[54px] transition duration-200 hover:rotate-45 hover:scale-110 active:scale-95 sm:w-[74px] cursor-pointer"
        aria-label={translate("Settings")}
      >
        <LocalizedImage src={settingImg} alt="Settings" className="w-full drop-shadow-lg" />
      </button>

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

export default EndingCollectionScreen
