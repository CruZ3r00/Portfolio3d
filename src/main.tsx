import { StrictMode } from 'react'
import { hydrateRoot } from 'react-dom/client'
import './index.css'
import './navigation.css'
import App from './App.tsx'
import { docLang } from './i18n'

const root = document.getElementById('root')!
const app = <StrictMode><App lang={docLang()} /></StrictMode>
hydrateRoot(root, app)
