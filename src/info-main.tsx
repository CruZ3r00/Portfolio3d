import { StrictMode } from 'react'
import { hydrateRoot } from 'react-dom/client'
import './index.css'
import './navigation.css'
import './info.css'
import Info, { Missing } from './Info'
import { docLang, type Page } from './i18n'

const root = document.getElementById('root')!
const { page } = document.body.dataset
const app = <StrictMode>{page === '404' ? <Missing /> : <Info page={page as Page} lang={docLang()} />}</StrictMode>
hydrateRoot(root, app)
