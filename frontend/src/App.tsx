import { useLanguage } from './i18n/locale'
import { DeviceShell } from './mobile/layout'
import { useEffect, useRef } from 'react'
import { createBrowserRouter, RouterProvider, useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { GoogleOAuthProvider } from '@react-oauth/google'
import { CharacterSelectScreen } from './screens/CharacterSelectScreen'
import { QuarterlySummary } from './screens/QuarterSummary'
import { TaskInteractionScreen } from './screens/TaskInteractionScreen'
import { TitleScreen } from './screens/TitleScreen'
import { MonthlyTaskSelection } from './screens/MonthlyTaskSelection'
import { EndingResultScreen } from './screens/EndingResultScreen'
import { EndingCollectionScreen } from './screens/EndingCollectionScreen'
import type { AppDispatch, RootState } from './store'
import { advanceQuarter } from './slices/gameSlice'
import { generateId } from './utils/gameResultTypes'
import { MusicProvider } from './contexts/MusicContext'
import { AuthRestore } from './components/common/AuthRestore'

function NextQuarterBridge() {
  const navigate = useNavigate()
  const dispatch = useDispatch<AppDispatch>()
  const currentQuarter = useSelector((s: RootState) => s.game.currentQuarter)
  const currentStats = useSelector((s: RootState) => s.game.currentStats)
  const runDecisions = useSelector((s: RootState) => s.game.runDecisions)
  const hasAdvanced = useRef(false)

  useEffect(() => {
    if (hasAdvanced.current) return
    hasAdvanced.current = true

    if (currentQuarter >= 4) {
      navigate('/ending-result', {
        replace: true,
        state: { snapshot: currentStats, runDecisions, resultId: generateId() },
      })
      return
    }

    dispatch(advanceQuarter())
    navigate('/monthly-task-selection', { replace: true })
  }, [currentQuarter, currentStats, dispatch, navigate, runDecisions])

  return null
}

// Restore the full Pages URL before the router reads the initial location.
const redirect = sessionStorage.getItem('spa_redirect')
if (redirect) {
  sessionStorage.removeItem('spa_redirect')
  if (redirect.startsWith(import.meta.env.BASE_URL) && !redirect.startsWith('//')) {
    window.history.replaceState(null, '', redirect)
  }
}

const router = createBrowserRouter([
  {
    path: '/',
    element: <TitleScreen />,
  },
  {
    path: '/characters',
    element: <CharacterSelectScreen />,
  },
  {
    path: '/monthly-task-selection',
    element: <MonthlyTaskSelection />,
  },
  {
    path: '/quarterly-summary',
    element: <QuarterlySummary />,
  },
  {
    path: '/next-quarter',
    element: <NextQuarterBridge />,
  },
  {
    path: '/task-interaction',
    element: <TaskInteractionScreen />,
  },
  {
    path: '/ending-result',
    element: <EndingResultScreen />,
  },
  {
    path: '/endings',
    element: <EndingCollectionScreen />,
  },
  {
    path: '*',
    element: <TitleScreen />,
  },
], { basename: import.meta.env.BASE_URL })

const googleClientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID as string)?.trim() || ''

if (!googleClientId) {
  console.warn('VITE_GOOGLE_CLIENT_ID is missing or empty. Google login will not function.')
}

export default function App() {
  useLanguage()
  return (
    <GoogleOAuthProvider clientId={googleClientId}>
      <MusicProvider>
        <AuthRestore />
        <DeviceShell><RouterProvider router={router} /></DeviceShell>
      </MusicProvider>
    </GoogleOAuthProvider>
  )
}
