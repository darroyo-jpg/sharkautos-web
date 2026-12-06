import ReactDOM from 'react-dom/client'
import App from './App'

// Sin StrictMode: los scripts originales del sitio no son idempotentes y no deben ejecutarse dos veces.
ReactDOM.createRoot(document.getElementById('root')!).render(<App />)
