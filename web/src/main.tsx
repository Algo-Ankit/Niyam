import '@fontsource/libre-caslon-display/400.css'
import '@fontsource-variable/hanken-grotesk'
import '@fontsource/fragment-mono/400.css'
import './styles/tokens.css'
import './styles/base.css'
import './styles/app.css'
import './styles/landing.css'

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import { App } from './App'

const root = document.getElementById('root')
if (!root) throw new Error('missing #root')
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
