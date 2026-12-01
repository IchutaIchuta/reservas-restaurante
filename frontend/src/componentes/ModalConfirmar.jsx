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
      <p className="text-sm text-texto-suave mb-6">{mensaje}</p>
      <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
        <button onClick={onCancelar} className="boton-secundario">
          Cancelar
        </button>
        <button
          onClick={onConfirmar}
          disabled={cargando}
          className={peligro ? 'boton-peligro' : 'boton-primario'}
        >
          {cargando ? 'Procesando...' : textoConfirmar}
        </button>
      </div>
    </Modal>
  )
}
