import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { FoundationPreview } from './preview/FoundationPreview'
import './styles/base.css'

const root = document.getElementById('root')
if (!root) throw new Error('Missing application root')

createRoot(root).render(
  <StrictMode>
    <FoundationPreview />
  </StrictMode>,
)
