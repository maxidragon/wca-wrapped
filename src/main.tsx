import '@fontsource-variable/archivo/wdth.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import { App } from './App.tsx'
import './page/base.css'
import { returnFromWca } from './session/login.ts'

const root = document.getElementById('root')
if (!root) throw new Error('index.html has no #root.')

const login = returnFromWca()

createRoot(root).render(
  <StrictMode>
    <HashRouter>
      <App login={login} />
    </HashRouter>
  </StrictMode>,
)
