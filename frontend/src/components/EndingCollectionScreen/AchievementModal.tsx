import { translate, useLanguage } from '../../i18n/locale'
import { useEffect, useMemo, useState } from 'react'
import { fetchAchievements, type BackendAchievement } from '../../api/achievements'

type AchievementModalProps = {
  earnedKeys: string[]
  onClose: () => void
}

export function AchievementModal({ earnedKeys, onClose }: AchievementModalProps) {
  useLanguage()
  const [achievements, setAchievements] = useState<BackendAchievement[]>([])

  useEffect(() => {
    fetchAchievements()
      .then(setAchievements)
      .catch((error) => {
        console.error('Failed to load achievements:', error)
      })
  }, [])

  const earnedSet = useMemo(() => new Set(earnedKeys), [earnedKeys])
  const unlockedCount = achievements.filter((item) => earnedSet.has(item.achievementKey)).length

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 px-4 py-6 backdrop-blur-sm"
      onClick={onClose}
    >
      <section
        className="max-h-[90vh] w-full max-w-[900px] overflow-y-auto rounded-[28px] border-[3px] border-[#b98755] bg-[#fff0cf] p-6 shadow-[0_20px_50px_rgba(0,0,0,0.38)]"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="mb-5 flex items-start justify-between gap-4 border-b border-[#d7b783] pb-4">
          <div>
            <p className="text-[12px] font-bold uppercase tracking-[0.25em] text-[#9a6840]">{translate("International Student Simulator")}</p>

            <h2 className="mt-1 text-[34px] font-bold leading-none text-[#5c3318]">{translate("Achievement Collection")}</h2>

            <p className="mt-2 text-[15px] text-[#7a5030]">{translate("Achievements Earned: ")}{translate(unlockedCount)} / {translate(achievements.length)}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-full border-2 border-[#8a5a32] bg-[#d9b16f] px-4 py-2 text-[14px] font-bold text-[#5c3318] transition hover:scale-105 active:scale-95"
          >{translate("Close")}</button>
        </header>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
{achievements.map((achievement) => {
  const isUnlocked = earnedSet.has(achievement.achievementKey)

  return (
    <article
      key={achievement.achievementKey}
      className={`rounded-[18px] border-[2px] p-4 shadow-sm ${
        isUnlocked
          ? 'border-[#cfa472] bg-[#fff8e8]'
          : 'border-[#b9a28b] bg-[#e9dfd0]'
      }`}
    >
      <div className="mb-3 flex items-center gap-3">
        <div
          className={`flex h-[48px] w-[48px] shrink-0 items-center justify-center rounded-full border-2 text-[22px] ${
            isUnlocked
              ? 'border-[#73864f] bg-[#dfe8b8]'
              : 'border-[#8a6a4a] bg-[#c9b69d]'
          }`}
        >
          {translate(isUnlocked ? '★' : '🔒')}
        </div>

        <div className="min-w-0">
          <h3 className="text-[18px] font-bold leading-tight text-[#5c3318]">
            {translate(achievement.title)}
          </h3>

          <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#9a6840]">
            {translate(isUnlocked ? 'Unlocked' : 'Locked')}
          </p>
        </div>
      </div>

      <p className="min-h-[72px] rounded-[12px] bg-[#f4e4c8]/80 px-3 py-3 text-[14px] leading-[1.45] text-[#714729]">
        {translate(isUnlocked
          ? achievement.description
          : 'This achievement is still locked. Continue playing to unlock it.')}
      </p>

      {achievement.conditionText && (
        <p className="mt-3 rounded-[10px] bg-[#e9d0a8] px-3 py-2 text-[12px] leading-[1.4] text-[#6b4427]">
          {translate(achievement.conditionText)}
        </p>
      )}
    </article>
  )
})}
        </div>
      </section>
    </div>
  )
}
