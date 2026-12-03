import { resetUserLocalStorage } from '@utils/localStorage'
import { useCallback } from 'react'
import { nhost } from 'src/nhost'

export default function useUserSignOut() {
  return useCallback(() => {
    // The refresh token is required to revoke the session server-side
    const refreshToken = nhost.getUserSession()?.refreshToken
    const signOut = nhost.auth.signOut({ refreshToken })
    resetUserLocalStorage()
    return signOut
  }, [])
}
