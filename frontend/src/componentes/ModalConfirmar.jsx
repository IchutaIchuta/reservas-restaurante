import Modal from './Modal.jsx'

// Pide confirmación antes de una acción (cerrar sesión, desactivar, etc.)
export default function ModalConfirmar({
  abierto,
  titulo,
  mensaje,
  textoConfirmar = 'Confirmar',
  peligro = false,
  cargando = false,
  onConfirmar,
  onCancelar,
}) {
  return (
    <Modal abierto={abierto} titulo={titulo} onCerrar={onCancelar}>
      <p className="text-gray-600 mb-6">{mensaje}</p>
      <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
        <button
          onClick={onCancelar}
          className="rounded-lg border border-gray-300 px-4 py-2 text-gray-700 hover:bg-gray-50"
        >
          Cancelar
        </button>
        <button
          onClick={onConfirmar}
          disabled={cargando}
          className={`rounded-lg px-4 py-2 font-semibold text-white disabled:opacity-50 ${
            peligro ? 'bg-red-600 hover:bg-red-700' : 'bg-orange-600 hover:bg-orange-700'
          }`}
        >
          {cargando ? 'Procesando...' : textoConfirmar}
        </button>
      </div>
    </Modal>
  )
}
