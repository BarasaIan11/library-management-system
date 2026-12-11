import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

function AdminRoute({ children }) {
  const { isAuthenticated, isLibrarian } = useAuth()
  const location = useLocation()
  if (!isAuthenticated) return <Navigate to="/login" replace state={{ from: location }} />
  if (!isLibrarian) return <main className="mx-auto max-w-3xl px-5 py-16"><h1 className="font-serif text-3xl text-stone-900">Not authorized</h1><p className="mt-3 text-sm text-stone-600">This page is available to librarians.</p></main>
  return children
}

export default AdminRoute
