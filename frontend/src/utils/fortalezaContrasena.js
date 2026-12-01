// Mismas reglas que el backend (CLAUDE.md, sección 6)
//  - DÉBIL: menos de 8 caracteres o un solo tipo de carácter
//  - INTERMEDIA: 8 o más caracteres y 2–3 tipos
//  - FUERTE: 10 o más caracteres y los 4 tipos
export function evaluarFortaleza(password = '') {
  const tipos = [/[a-z]/, /[A-Z]/, /[0-9]/, /[^a-zA-Z0-9]/].filter((regex) =>
    regex.test(password),
  ).length

  if (password.length < 8 || tipos <= 1) return 'DEBIL'
  if (password.length >= 10 && tipos === 4) return 'FUERTE'
  return 'INTERMEDIA'
}
