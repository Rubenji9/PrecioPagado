import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { Panel } from './components/panel/Panel'
import { iniciarTema } from './lib/tema'

iniciarTema()
createRoot(document.getElementById('root')!).render(<StrictMode><Panel /></StrictMode>)
