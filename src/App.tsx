import { useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { useConvexAuth, useMutation, useQuery } from 'convex/react'
import posthog from 'posthog-js'
import { api } from '../convex/_generated/api'
import BottomNav from './components/BottomNav'
import AuthScreen from './components/AuthScreen'
import CheckPage from './pages/CheckPage'
import CheckNewPage from './pages/CheckNewPage'
import ProspectsPage from './pages/ProspectsPage'
import RankingsPage from './pages/RankingsPage'
import ProfilePage from './pages/ProfilePage'
import PreferencePage from './pages/PreferencePage'
import ResultPage from './pages/ResultPage'
import ProspectDetailPage from './pages/ProspectDetailPage'
import NewConversationPage from './pages/NewConversationPage'
import PrivacyPage from './pages/PrivacyPage'

function LoadingScreen() {
  return (
    <div className="flex h-full items-center justify-center bg-primary">
      <svg className="w-10 h-10 animate-spin text-accent" viewBox="0 0 24 24" fill="none">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
      </svg>
    </div>
  )
}

function AppLayout() {
  const location = useLocation()

  useEffect(() => {
    posthog.capture('page_view', { path: location.pathname })
  }, [location.pathname])

  const isSubPage =
    location.pathname.startsWith('/check/') ||
    location.pathname.startsWith('/result/') ||
    location.pathname.startsWith('/profile/preferences/') ||
    location.pathname.startsWith('/prospects/') ||
    location.pathname === '/privacy'

  return (
    <div className="relative h-full flex flex-col overflow-hidden bg-surface">
      <main className="flex-1 overflow-hidden relative">
        <Routes>
          <Route path="/" element={<CheckPage />} />
          <Route path="/check/new" element={<CheckNewPage />} />
          <Route path="/result/:id" element={<ResultPage />} />
          <Route path="/prospects" element={<ProspectsPage />} />
          <Route path="/rankings" element={<RankingsPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/profile/preferences/:category" element={<PreferencePage />} />
          <Route path="/prospects/:id" element={<ProspectDetailPage />} />
          <Route path="/prospects/:id/new-conversation" element={<NewConversationPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      {!isSubPage && <BottomNav />}
    </div>
  )
}

function AuthGate() {
  const { isLoading, isAuthenticated } = useConvexAuth()
  const upsertUser = useMutation(api.users.upsertUser)
  const currentUser = useQuery(api.users.getCurrentUser)
  const location = useLocation()

  useEffect(() => {
    if (isAuthenticated) {
      void upsertUser()
    }
  }, [isAuthenticated, upsertUser])

  useEffect(() => {
    if (isAuthenticated && currentUser) {
      posthog.identify(currentUser._id, {
        email: currentUser.email,
        name: currentUser.name,
      })
    }
  }, [isAuthenticated, currentUser])

  if (isLoading && location.pathname !== '/privacy') return <LoadingScreen />
  if (!isAuthenticated && location.pathname !== '/privacy') return <AuthScreen />
  return <AppLayout />
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthGate />
    </BrowserRouter>
  )
}
