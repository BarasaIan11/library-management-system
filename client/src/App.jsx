import { Link, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext.jsx'
import { ReadingListProvider } from './context/ReadingListContext.jsx'
import Navbar from './components/Navbar.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import AdminRoute from './components/AdminRoute.jsx'
import BookDetail from './pages/BookDetail.jsx'
import BorrowRequestsPage from './pages/BorrowRequestsPage.jsx'
import HomePage from './pages/HomePage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import ReadingListPage from './pages/ReadingListPage.jsx'
import RegisterPage from './pages/RegisterPage.jsx'
import SpaceBookingPage from './pages/SpaceBookingPage.jsx'
import AdminBorrowRequestsPage from './pages/admin/AdminBorrowRequestsPage.jsx'
import AdminBookingsPage from './pages/admin/AdminBookingsPage.jsx'
import ReservationsPage from './pages/ReservationsPage.jsx'

function NotFound() {
  return (
    <section className="mx-auto max-w-7xl px-5 py-24 text-center sm:px-8">
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-emerald-800">404</p>
      <h1 className="mt-4 text-4xl font-semibold tracking-tight text-stone-900">Page not found</h1>
      <Link className="mt-6 inline-flex text-sm font-semibold text-emerald-800 underline underline-offset-4" to="/">
        Return to the catalog
      </Link>
    </section>
  )
}

function App() {
  return (
    <AuthProvider>
      <ReadingListProvider>
        <div className="min-h-screen bg-[#f6f7f4] text-stone-800">
          <Navbar />
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/books/:id" element={<BookDetail />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/reading-list" element={<ReadingListPage />} />
            <Route path="/spaces/book" element={<ProtectedRoute><SpaceBookingPage /></ProtectedRoute>} />
            <Route path="/borrow-requests" element={<ProtectedRoute><BorrowRequestsPage /></ProtectedRoute>} />
            <Route path="/reservations" element={<ProtectedRoute><ReservationsPage /></ProtectedRoute>} />
            <Route path="/admin/borrow-requests" element={<AdminRoute><AdminBorrowRequestsPage /></AdminRoute>} />
            <Route path="/admin/bookings" element={<AdminRoute><AdminBookingsPage /></AdminRoute>} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </div>
      </ReadingListProvider>
    </AuthProvider>
  )
}

export default App
