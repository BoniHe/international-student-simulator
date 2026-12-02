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
          ['access_token']: tokenResponse.access_token,
        })
        dispatch(loginSuccess(data))
        navigate('/characters')
      } catch {
        // silently ignore
      }
    },
  })

  return (
    <button type="button" onClick={() => googleLogin()} className="entry-text-button">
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
    <div className="entry-actions">
      <div className="entry-play-actions">
        <button type="button" className="entry-button entry-button--primary" onClick={onStart}>
          {translate('Start Game')} <span aria-hidden="true">→</span>
        </button>
      </div>
      <div className="entry-utility-actions">
        <button type="button" className="entry-text-button" onClick={onAbout}>
          {translate('About Us')}
        </button>
        {isLoggedIn ? (
          <button type="button" className="entry-text-button" onClick={onLogout}>
            {translate('Sign Out')}
          </button>
        ) : googleClientId ? (
          <GoogleSignInButton />
        ) : null}
      </div>
    </div>
  )
}
