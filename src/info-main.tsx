import { StrictMode } from 'react'
import { hydrateRoot } from 'react-dom/client'
import './index.css'
import './navigation.css'
import './info.css'
import Info from './Info'

const root = document.getElementById('root')!
const app = <StrictMode><Info page={document.body.dataset.page!} /></StrictMode>
hydrateRoot(root, app)
