import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.tsx'
import RealtimeBridge from './components/RealtimeBridge.tsx'
import { AuthProvider } from './context/AuthContext.tsx'
import { SavedJobsProvider } from './context/SavedJobsContext.tsx'
import 'leaflet/dist/leaflet.css'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <RealtimeBridge />
        <SavedJobsProvider>
          <App />
        </SavedJobsProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
