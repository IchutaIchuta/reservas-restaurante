// Contenedor común para las pantallas de login, registro y recuperación
export default function TarjetaAuth({ titulo, subtitulo, children }) {
  return (
    <main className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-100 flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-lg p-6 sm:p-8">
        <p className="text-center text-sm font-semibold text-orange-600 tracking-wide uppercase mb-2">
          Reservas Restaurante
        </p>
        <h1 className="text-2xl font-bold text-gray-800 text-center">{titulo}</h1>
        {subtitulo && <p className="text-gray-500 text-center mt-1 mb-6">{subtitulo}</p>}
        {!subtitulo && <div className="mb-6" />}
        {children}
      </div>
    </main>
  )
}
