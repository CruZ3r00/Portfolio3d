import { StrictMode } from 'react'
import { hydrateRoot } from 'react-dom/client'
import './index.css'
import './navigation.css'
import './info.css'
import Info from './Info'
import { docLang, type Page } from './i18n'

const root = document.getElementById('root')!
const app = <StrictMode><Info page={document.body.dataset.page as Page} lang={docLang()} /></StrictMode>
hydrateRoot(root, app)
