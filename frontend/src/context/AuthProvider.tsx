import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { useQueryClient } from "@tanstack/react-query"
import { AuthContext } from "./authContext"
import type { AuthUser, Permission } from "./authContext"

type AuthProviderProps = {
  children: React.ReactNode
}

function readStoredUser(): AuthUser | null {
  try {
    const user = JSON.parse(localStorage.getItem("user") ?? "null") as AuthUser | null
    return user && Array.isArray(user.permissions) ? user : null
  } catch {
    return null
  }
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [token, setToken] = useState<string | null>(localStorage.getItem("token"))
  const [user, setUser] = useState<AuthUser | null>(readStoredUser)
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const permissions = user?.permissions ?? []

  const login = (newToken: string, user: AuthUser) => {
    localStorage.setItem("token", newToken)
    localStorage.setItem("user", JSON.stringify(user))
    setToken(newToken)
    setUser(user)
    navigate("/dashboard", { replace: true })
  }

  const logout = () => {
    localStorage.removeItem("token")
    localStorage.removeItem("user")

    setToken(null)
    setUser(null)
    // The next user must not see this user's cached records
    queryClient.clear()

    navigate("/login", { replace: true })
  }

  const hasPermission = (permission: Permission) =>
    permissions.includes(permission)

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        permissions,
        login,
        logout,
        isLoggedIn: !!token,
        hasPermission,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
