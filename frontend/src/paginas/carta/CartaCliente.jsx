import VistaCarta from './VistaCarta.jsx'

// Carta dentro del panel (con sesión). En celular la barra de categorías
// queda debajo de la barra superior del layout (53 px de alto).
export default function CartaCliente() {
  return (
    <div className="max-w-5xl">
      <h1 className="titulo-pagina mb-2">Carta</h1>
      <VistaCarta claseSticky="top-[53px] md:top-0" />
    </div>
  )
}
