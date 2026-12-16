import { Route, Routes, Navigate } from 'react-router-dom'
import { ToastProvider } from './components/ui/Toast'
import { ConfirmProvider } from './components/ui/Confirm'
import { AuthProvider, useAuth } from './data/AuthContext'
import { StoreProvider } from './data/StoreContext'
import AppShell from './components/layout/AppShell'
import { Spinner } from './components/ui/Bits'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Ideas from './pages/Ideas'
import Pipeline from './pages/Pipeline'
import Workspace from './pages/Workspace'
import Planner from './pages/Planner'
import Projects from './pages/Projects'
import BRoll from './pages/BRoll'
import Published from './pages/Published'
import Intelligence from './pages/Intelligence'
import Pillars from './pages/Pillars'
import SettingsPage from './pages/Settings'

function Gate() {
  const { ready, session, localMode } = useAuth()
  if (!ready) return <Spinner label="checking in…" />
  if (!localMode && !session) return <Login />
  return (
    <StoreProvider userKey={session?.user?.id || 'local'}>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<Dashboard />} />
          <Route path="ideas" element={<Ideas />} />
          <Route path="pipeline" element={<Pipeline />} />
          <Route path="content/:id" element={<Workspace />} />
          <Route path="planner" element={<Planner />} />
          <Route path="projects" element={<Projects />} />
          <Route path="broll" element={<BRoll />} />
          <Route path="published" element={<Published />} />
          <Route path="intelligence" element={<Intelligence />} />
          <Route path="pillars" element={<Pillars />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </StoreProvider>
  )
}

export default function App() {
  return (
    <ToastProvider>
      <ConfirmProvider>
        <AuthProvider>
          <Gate />
        </AuthProvider>
      </ConfirmProvider>
    </ToastProvider>
  )
}
