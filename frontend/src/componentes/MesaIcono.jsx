// Dibujo simple de una mesa con dos sillas, visto desde arriba (como en un plano del salón).
// Usa currentColor: el color lo decide quien lo usa (blanco en la tarjeta normal, gris en la inactiva).
export default function MesaIcono({ className = '' }) {
  return (
    <svg
      viewBox="0 0 72 44"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {/* Mesa */}
      <rect x="18" y="5" width="36" height="34" rx="6" />
      {/* Silla izquierda: asiento y respaldo */}
      <rect x="5" y="13" width="9" height="18" rx="3" />
      <path d="M2 15v14" strokeLinecap="round" />
      {/* Silla derecha */}
      <rect x="58" y="13" width="9" height="18" rx="3" />
      <path d="M70 15v14" strokeLinecap="round" />
    </svg>
  )
}
