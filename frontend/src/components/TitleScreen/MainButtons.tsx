import { translate, useLanguage } from '../../i18n/locale'
import { useNavigate } from 'react-router-dom'
import { useDispatch } from 'react-redux'
import { useGoogleLogin } from '@react-oauth/google'
import { post } from '../../utils/request'
import { loginSuccess } from '../../slices/authSlice'
import type { AppDispatch } from '../../store'

interface AuthResponse {
  token: string
  userId: string
  username: string
  email: string
  achievements?: string[]
  endings?: string[]
  totalPlays?: number
}

const googleClientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID as string)?.trim() || ''

function GoogleSignInButton() {
  useLanguage()
  const navigate = useNavigate()
  const dispatch = useDispatch<AppDispatch>()

  const googleLogin = useGoogleLogin({
    scope: 'email profile openid',
    onSuccess: async (tokenResponse) => {
      try {
        const data = await post<AuthResponse>('/user/google', {
          access_token: tokenResponse.access_token,
        })
        dispatch(loginSuccess(data))
        navigate('/characters')
      } catch {
        // silently ignore
      }
    },
  })

  return (
    <button type="button" className="sim-secondary-action" onClick={() => googleLogin()}>
      {translate('Sign In')}
    </button>
  )
}

export function MainButtons({
  onStart,
  onAbout,
  onLogout,
  isLoggedIn,
}: {
  onStart: () => void
  onAbout: () => void
  onLogout: () => void
  isLoggedIn?: boolean
}) {
  useLanguage()
  return (
    <div className="sim-hero-actions">
      <button type="button" className="sim-primary-action" onClick={onStart}>
        {translate('Start Game')} <span aria-hidden="true">→</span>
      </button>
      <div className="sim-hero-secondary">
        {!isLoggedIn && googleClientId && <GoogleSignInButton />}
        {isLoggedIn && (
          <button type="button" className="sim-secondary-action" onClick={onLogout}>
            {translate('Sign Out')}
          </button>
        )}
        <button type="button" className="sim-secondary-action" onClick={onAbout}>
          {translate('About Us')}
        </button>
      </div>
    </div>
  )
}
