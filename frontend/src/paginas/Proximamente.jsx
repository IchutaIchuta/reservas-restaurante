// Página provisional para las secciones de los próximos módulos
export default function Proximamente({ titulo, icono }) {
  return (
    <div className="max-w-5xl">
      <h1 className="text-2xl font-bold text-gray-800 mb-6">{titulo}</h1>
      <div className="rounded-2xl bg-white p-10 text-center shadow-sm">
        <p className="text-5xl mb-4">{icono}</p>
        <p className="text-xl font-semibold text-gray-700">Próximamente</p>
        <p className="text-gray-500 mt-1">Esta sección estará disponible en un próximo módulo.</p>
      </div>
    </div>
  )
}
