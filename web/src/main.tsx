import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.tsx'
import { AuthProvider } from './context/AuthContext.tsx'
import { SavedJobsProvider } from './context/SavedJobsContext.tsx'
import 'leaflet/dist/leaflet.css'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <SavedJobsProvider>
          <App />
        </SavedJobsProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
