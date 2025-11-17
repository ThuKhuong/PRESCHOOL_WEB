import { Navigate } from 'react-router-dom'

export default function RequireRole({ role, children }) {
  let currentRole = null
  try {
    const u = JSON.parse(localStorage.getItem('user') || 'null')
    currentRole = u?.role || null
  } catch {}
  const hasToken = !!localStorage.getItem('token')
  // Nếu chưa đăng nhập → chuyển tới trang đăng nhập riêng
  if (!hasToken) return <Navigate to="/login" replace />

  if (role && currentRole !== role) {
    const target = currentRole === 'teacher' ? '/teacher' : '/dashboard'
    return <Navigate to={target} replace />
  }

  return children
}