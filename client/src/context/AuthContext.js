import { createContext, useReducer, useEffect, useCallback, useMemo } from 'react'
import { setAccessToken, setSessionLostHandler, refreshSession } from '../api/client'
import * as authApi from '../api/auth.api'

export const AuthContext = createContext(null)

const initialState = {
  status: 'loading',
  user: null
}

function reducer(state, action) {
  if (action.type === 'AUTH_READY') {
    return { status: 'authenticated', user: action.user }
  }
  if (action.type === 'AUTH_EMPTY') {
    return { status: 'unauthenticated', user: null }
  }
  if (action.type === 'USER_UPDATED') {
    return { ...state, user: action.user }
  }
  return state
}

export function AuthProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState)

  const signIn = useCallback(function (data) {
    setAccessToken(data.accessToken)
    dispatch({ type: 'AUTH_READY', user: data.user })
  }, [])

  const clearSession = useCallback(function () {
    setAccessToken(null)
    dispatch({ type: 'AUTH_EMPTY' })
  }, [])

  const updateUser = useCallback(function (user) {
    dispatch({ type: 'USER_UPDATED', user: user })
  }, [])

  const signOut = useCallback(
    async function () {
      await authApi.logout().catch(function () {
        return null
      })
      clearSession()
    },
    [clearSession]
  )

  const signOutEverywhere = useCallback(
    async function () {
      await authApi.logoutAll().catch(function () {
        return null
      })
      clearSession()
    },
    [clearSession]
  )

  useEffect(
    function () {
      setSessionLostHandler(clearSession)

      return function () {
        setSessionLostHandler(null)
      }
    },
    [clearSession]
  )

  useEffect(
    function () {
      let active = true

      refreshSession()
        .then(function (data) {
          if (!active) return
          dispatch({ type: 'AUTH_READY', user: data.user })
        })
        .catch(function () {
          if (!active) return
          setAccessToken(null)
          dispatch({ type: 'AUTH_EMPTY' })
        })

      return function () {
        active = false
      }
    },
    []
  )

  const value = useMemo(
    function () {
      return {
        status: state.status,
        user: state.user,
        isLoading: state.status === 'loading',
        isAuthenticated: state.status === 'authenticated',
        isAdmin: state.user ? state.user.role === 'admin' : false,
        signIn: signIn,
        signOut: signOut,
        signOutEverywhere: signOutEverywhere,
        clearSession: clearSession,
        updateUser: updateUser
      }
    },
    [state, signIn, signOut, signOutEverywhere, clearSession, updateUser]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
