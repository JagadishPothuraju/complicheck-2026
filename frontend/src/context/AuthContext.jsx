
import {
  createContext,
  useContext,
  useEffect,
  useState,
} from 'react'

import {
  loginUser,
  getCurrentUser,
} from '../api/complicheckClient.ts'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)

  const [token, setToken] = useState(
    () => sessionStorage.getItem('complicheck_token')
  )

  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    async function restoreSession() {
      if (!token) {
        setLoading(false)
        return
      }

      // Only accept a string containing a three-part JWT.
      const validFormat =
        typeof token === 'string' &&
        token.split('.').length === 3

      if (!validFormat) {
        sessionStorage.removeItem('complicheck_token')

        if (active) {
          setToken(null)
          setUser(null)
          setLoading(false)
        }
        return
      }

      try {
        const currentUser = await getCurrentUser(token)

        if (active) {
          setUser(currentUser)
        }
      } catch (error) {
        sessionStorage.removeItem('complicheck_token')

        if (active) {
          setToken(null)
          setUser(null)
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    restoreSession()

    return () => {
      active = false
    }
  }, [token])

  async function login(email, password) {
    const response = await loginUser({ email, password })

    const accessToken = response?.access_token

    console.log('Login response structure:', {
      responseType: typeof response,
      accessTokenType: typeof accessToken,
      accessTokenExists: Boolean(accessToken),
      accessTokenLength:
        typeof accessToken === 'string'
          ? accessToken.length
          : null,
      accessTokenSegments:
        typeof accessToken === 'string'
          ? accessToken.split('.').length
          : null,
    })

    if (
      typeof accessToken !== 'string' ||
      accessToken.split('.').length !== 3
    ) {
      throw new Error(
        'Login did not return a valid JWT authentication token.'
      )
    }

    sessionStorage.setItem(
      'complicheck_token',
      accessToken
    )

    setToken(accessToken)
    setUser(response.user)

    return response.user
  }

  function logout() {
    sessionStorage.removeItem('complicheck_token')
    setToken(null)
    setUser(null)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        logout,
        isAuthenticated: Boolean(token && user),
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error(
      'useAuth must be used inside AuthProvider'
    )
  }

  return context
}
