import { translate, useLanguage } from '../../i18n/locale'
export function SettingsModal({
  musicEnabled,
  sfxEnabled,
  onMusicToggle,
  onSfxToggle,
  onClose,
}: {
  musicEnabled: boolean
  sfxEnabled: boolean
  onMusicToggle: (value: boolean) => void
  onSfxToggle: (value: boolean) => void
  onClose: () => void
}) {
  useLanguage()
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-black/35 px-4 backdrop-blur-sm">
      <div className="sim-modal-panel settings-panel w-full max-w-md rounded-[2rem] border-4 border-[#7a4b2b] bg-[#f7e8c6] p-6 shadow-[0_20px_60px_rgba(0,0,0,0.45)]">
        <div className="text-center">
          <p className="text-xs font-bold uppercase tracking-[0.35em] text-[#9a6a3e]">{translate("Settings")}</p>
          <h2 className="mt-2 text-3xl font-bold text-[#7a4b2b]">{translate("Game Settings")}</h2>
        </div>

        <div className="mt-6 space-y-6">
          <div className="sim-modal-row flex items-center justify-between rounded-2xl border-2 border-[#c49a61]/70 bg-[#fff7df]/75 px-4 py-3">
            <span className="font-bold text-[#6b4427]">{translate("Music")}</span>
            <button
              type="button"
              onClick={() => onMusicToggle(!musicEnabled)}
              aria-pressed={musicEnabled}
              aria-label={translate('Music')}
              className={`rounded-full border-2 px-5 py-1.5 text-sm font-bold transition active:scale-95 ${
                musicEnabled
                  ? 'border-[#6b3f25] bg-[#9a5f2d] text-[#fff3d2] hover:bg-[#7a4b2b]'
                  : 'border-[#c49a61] bg-[#d9bd87] text-[#6b4427] hover:bg-[#c9ad77]'
              }`}
            >
              {translate(musicEnabled ? 'ON' : 'OFF')}
            </button>
          </div>

          <div className="sim-modal-row flex items-center justify-between rounded-2xl border-2 border-[#c49a61]/70 bg-[#fff7df]/75 px-4 py-3">
            <span className="font-bold text-[#6b4427]">{translate("Sound Effects")}</span>
            <button
              type="button"
              onClick={() => onSfxToggle(!sfxEnabled)}
              aria-pressed={sfxEnabled}
              aria-label={translate('Sound Effects')}
              className={`rounded-full border-2 px-5 py-1.5 text-sm font-bold transition active:scale-95 ${
                sfxEnabled
                  ? 'border-[#6b3f25] bg-[#9a5f2d] text-[#fff3d2] hover:bg-[#7a4b2b]'
                  : 'border-[#c49a61] bg-[#d9bd87] text-[#6b4427] hover:bg-[#c9ad77]'
              }`}
            >
              {translate(sfxEnabled ? 'ON' : 'OFF')}
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mx-auto mt-6 block rounded-full border-2 border-[#6b3f25] bg-[#9a5f2d] px-8 py-3 text-sm font-bold uppercase tracking-[0.18em] text-[#fff3d2] shadow-md transition hover:-translate-y-0.5 hover:bg-[#7a4b2b] active:scale-95"
        >{translate("Close")}</button>
      </div>
    </div>
  )
}
