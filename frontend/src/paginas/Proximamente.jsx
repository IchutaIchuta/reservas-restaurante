// Página provisional para las secciones de los próximos módulos
export default function Proximamente({ titulo, icono: Icono }) {
  return (
    <div className="max-w-5xl">
      <h1 className="titulo-pagina mb-6">{titulo}</h1>
      <div className="tarjeta flex flex-col items-center p-10 text-center">
        <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-texto-suave">
          <Icono size={20} strokeWidth={1.75} />
        </span>
        <p className="font-semibold">Próximamente</p>
        <p className="mt-1 text-sm text-texto-suave">Esta sección estará disponible en un próximo módulo.</p>
      </div>
    </div>
  )
}
