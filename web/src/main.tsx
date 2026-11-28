import '@fontsource-variable/funnel-display'
import '@fontsource-variable/hanken-grotesk'
import '@fontsource/fragment-mono/400.css'
import 'lenis/dist/lenis.css'
import './styles/tokens.css'
import './styles/base.css'
import './styles/app.css'
import './styles/pipeline.css'
import './styles/ask.css'
import './styles/nav.css'
import './styles/hero.css'
import './styles/plane.css'
import './styles/beats.css'
import './styles/toolkit.css'
import './styles/close.css'
import './styles/footer.css'

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import { App } from './App'
import { NotFound } from './components/NotFound'

const root = document.getElementById('root')
if (!root) throw new Error('missing #root')

// Single route app: anything but the landing path gets the 404 view instead of a router.
const isHome = ['/', '/index.html'].includes(window.location.pathname)

createRoot(root).render(<StrictMode>{isHome ? <App /> : <NotFound />}</StrictMode>)
