import Landing from './Landing'
import Automotoras from './Automotoras'
import Wizard from './Wizard'
import Seguimiento from './Seguimiento'
import Terminos from './Terminos'
import './transferir.css'

// Módulo «Transferir mi auto»: React nativo, sin HTML heredado ni dangerouslySetInnerHTML.
export default function Transferir({ vista }: { vista: 'persona' | 'automotoras' | 'iniciar' | 'seguimiento' | 'terminos' }) {
  if (vista === 'automotoras') return <Automotoras />
  if (vista === 'iniciar') return <Wizard />
  if (vista === 'seguimiento') return <Seguimiento />
  if (vista === 'terminos') return <Terminos />
  return <Landing />
}
