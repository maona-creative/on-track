import './App.css'
import {Routes, Route, useLocation} from 'react-router-dom'
import Today from './pages/Today'
import Plans from './pages/Plans'
import Progress from './pages/Progress'
import Login from './pages/Login'
import Onboarding from './pages/Onboarding'
import Register from './pages/Register'
import VerifyEmail from './pages/VerifyEmail'
import ForgotPassword from './pages/ForgotPassword'
import Navigation from './components/Navigation'
import ProtectedRoute from './components/ProtectedRoute'

const AUTH_PATHS = ['/login', '/register', '/verify-email', '/forgot-password', '/onboarding'];

function App() {
  const { pathname } = useLocation();
  const isAuthPage = AUTH_PATHS.includes(pathname);

  return (
    <>
      <Routes>
        {/* Auth is paused (2026-12-11): main pages are open. Wrap them in ProtectedRoute again later. */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/onboarding" element={<ProtectedRoute><Onboarding /></ProtectedRoute>} />
        <Route path="/" element={<Today />} />
        <Route path="/plans" element={<Plans />} />
        <Route path="/progress" element={<Progress />} />
      </Routes>
      {!isAuthPage && <Navigation />}
    </>
  );
}

export default App
