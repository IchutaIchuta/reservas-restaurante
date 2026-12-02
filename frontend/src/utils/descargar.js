import api, { mensajeError } from '../api/cliente.js'

// Descarga un archivo de la API (por ejemplo un PDF) con el token de la sesión
// y lo guarda con el nombre indicado. Si falla, lanza un Error con el mensaje del backend.
export async function descargarArchivo(url, nombre, params) {
  try {
    const { data } = await api.get(url, { params, responseType: 'blob' })
    const enlace = document.createElement('a')
    enlace.href = URL.createObjectURL(data)
    enlace.download = nombre
    document.body.appendChild(enlace)
    enlace.click()
    enlace.remove()
    setTimeout(() => URL.revokeObjectURL(enlace.href), 1000)
  } catch (error) {
    // Con responseType "blob" el error del backend también llega como blob: se lee como JSON
    const datos = error.response?.data
    if (datos instanceof Blob) {
      try {
        error.response.data = JSON.parse(await datos.text())
      } catch {
        // no era JSON: se usa el mensaje genérico
      }
    }
    throw new Error(mensajeError(error))
  }
}
