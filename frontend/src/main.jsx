import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.jsx'
import { AuthProvider } from './contexto/AuthContext.jsx'
import { ConfiguracionProvider } from './contexto/ConfiguracionContext.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <ConfiguracionProvider>
      <AuthProvider>
        <App />
      </AuthProvider>
      </ConfiguracionProvider>
    </BrowserRouter>
  </StrictMode>,
)
