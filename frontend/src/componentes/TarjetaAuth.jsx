import { useConfiguracion } from '../contexto/ConfiguracionContext.jsx'

// Contenedor común para las pantallas de login, registro y recuperación
export default function TarjetaAuth({ titulo, subtitulo, children }) {
  const { configuracion } = useConfiguracion()
  const { nombreRestaurante, horaApertura, horaCierre } = configuracion

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <p className="text-lg font-semibold">{nombreRestaurante}</p>
          {horaApertura && (
            <p className="text-sm text-texto-suave">
              Atendemos de {horaApertura} a {horaCierre}
            </p>
          )}
        </div>

        <div className="tarjeta p-6 sm:p-8">
          <h1 className="text-xl font-semibold">{titulo}</h1>
          {subtitulo && <p className="mt-1 text-sm text-texto-suave">{subtitulo}</p>}
          <div className="mt-6">{children}</div>
        </div>
      </div>
    </main>
  )
}
