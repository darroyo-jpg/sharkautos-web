import { Suspense, lazy } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import LegacyPage, { type PageData } from './LegacyPage'

const Transferir = lazy(() => import('./transferir/Transferir'))

const modulos = import.meta.glob<{ default: PageData }>('./pages-data/*.json')

const paginas = Object.entries(modulos).map(([ruta, cargar]) => {
  const slug = ruta.replace('./pages-data/', '').replace('.json', '')
  const path = slug === 'home' ? '/' : '/' + slug.replaceAll('__', '/')
  const Pagina = lazy(async () => {
    const m = await cargar()
    return { default: () => <LegacyPage data={m.default} /> }
  })
  return { path, Pagina }
})

export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={null}>
        <Routes>
          {paginas.map(({ path, Pagina }) => (
            <Route key={path} path={path} element={<Pagina />} />
          ))}
          <Route path="/transferir" element={<Transferir vista="persona" />} />
          <Route path="/transferir/automotoras" element={<Transferir vista="automotoras" />} />
          <Route path="/transferir/iniciar" element={<Transferir vista="iniciar" />} />
          <Route path="/transferir/seguimiento" element={<Transferir vista="seguimiento" />} />
          <Route path="/transferir/terminos" element={<Transferir vista="terminos" />} />
          <Route path="*" element={<p style={{ padding: 24 }}>Página no encontrada</p>} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
