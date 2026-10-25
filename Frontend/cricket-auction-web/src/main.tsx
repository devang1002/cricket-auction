import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'

// Enforce Dark Mode Only across the entire application
try {
  localStorage.setItem('cricket_heroes_theme', 'dark');
  document.documentElement.classList.add('dark');
  document.documentElement.classList.remove('light');
} catch {}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
