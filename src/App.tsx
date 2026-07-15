import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom'
import BottomNav from './components/BottomNav'
import CheckPage from './pages/CheckPage'
import CheckNewPage from './pages/CheckNewPage'
import ProspectsPage from './pages/ProspectsPage'
import RankingsPage from './pages/RankingsPage'
import ProfilePage from './pages/ProfilePage'
import ResultPage from './pages/ResultPage'

function AppLayout() {
  const location = useLocation()
  const isSubPage =
    location.pathname.startsWith('/check/') ||
    location.pathname.startsWith('/result/')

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
        </Routes>
      </main>
      {!isSubPage && <BottomNav />}
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AppLayout />
    </BrowserRouter>
  )
}
