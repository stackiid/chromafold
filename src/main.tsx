import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import './styles/base.css'
import './styles/responsive.css'
import './styles/editor.css'
import './styles/mesh.css'
import './styles/projects.css'
import './styles/fields.css'
import './styles/patterns.css'
import './styles/materials.css'
import './styles/catalogue.css'
import { Workspace } from './projects/workspace'

const root = document.getElementById('root')
if (!root) throw new Error('Missing application root')

const book = new Workspace()
const ui = createRoot(root)
root.textContent = 'Opening Chromafold…'
void book.start().then(() => {
  ui.render(
    <StrictMode>
      <App book={book} />
    </StrictMode>,
  )
})
