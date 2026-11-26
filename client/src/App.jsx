import './App.css'
import {Routes, Route} from 'react-router-dom'
import Today from './pages/Today'
import Plans from './pages/Plans'
import Progress from './pages/Progress'
import Login from './pages/Login'
import Navigation from './components/Navigation'
import ProtectedRoute from './components/ProtectedRoute'

function App() {
  return (
    <>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<ProtectedRoute><Today /></ProtectedRoute>} />
        <Route path="/plans" element={<ProtectedRoute><Plans /></ProtectedRoute>} />
        <Route path="/progress" element={<ProtectedRoute><Progress /></ProtectedRoute>} />
      </Routes>
      <Navigation />
    </>
  );
}

export default App
