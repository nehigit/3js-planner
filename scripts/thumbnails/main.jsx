import { createRoot } from 'react-dom/client'
import Thumbnails from './Thumbnails'

// no StrictMode: it would run Turntable's effect twice and render every item twice
createRoot(document.getElementById('root')).render(<Thumbnails />)
