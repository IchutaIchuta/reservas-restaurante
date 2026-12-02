import { useState } from 'react'
import { FileDown } from 'lucide-react'
import { descargarArchivo } from '../utils/descargar.js'

// Descarga el comprobante PDF de una reserva CONFIRMADA (cliente y Recepción)
// "texto" permite una etiqueta corta donde hay poco espacio (la bandeja de Recepción)
export default function BotonComprobante({ reserva, className = '', texto = 'Descargar comprobante' }) {
  const [descargando, setDescargando] = useState(false)
  const [error, setError] = useState('')

  async function descargar() {
    setError('')
    setDescargando(true)
    try {
      await descargarArchivo(`/reservas/${reserva.id}/comprobante`, `comprobante-${reserva.codigo}.pdf`)
    } catch (e) {
      setError(e.message)
    } finally {
      setDescargando(false)
    }
  }

  return (
    <span className="flex flex-col">
      <button
        type="button"
        onClick={descargar}
        disabled={descargando}
        aria-label={`Descargar comprobante de ${reserva.codigo}`}
        className={`boton-secundario whitespace-nowrap ${className}`}
      >
        <FileDown size={18} strokeWidth={1.75} />
        {descargando ? 'Descargando...' : texto}
      </button>
      {error && (
        <span className="error-campo" role="alert">
          {error}
        </span>
      )}
    </span>
  )
}
