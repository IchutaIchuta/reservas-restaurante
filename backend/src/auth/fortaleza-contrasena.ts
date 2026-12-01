import { registerDecorator, ValidationOptions } from 'class-validator';

export type Fortaleza = 'DEBIL' | 'INTERMEDIA' | 'FUERTE';

// Mismas reglas que el indicador del frontend (CLAUDE.md, sección 6)
export function evaluarFortaleza(password: string): Fortaleza {
  const tipos = [/[a-z]/, /[A-Z]/, /[0-9]/, /[^a-zA-Z0-9]/].filter((regex) =>
    regex.test(password),
  ).length;

  if (password.length < 8 || tipos <= 1) return 'DEBIL';
  if (password.length >= 10 && tipos === 4) return 'FUERTE';
  return 'INTERMEDIA';
}

// Decorador para los DTOs: rechaza las contraseñas DÉBILES
export function ContrasenaNoDebil(opciones?: ValidationOptions) {
  return function (objeto: object, propiedad: string) {
    registerDecorator({
      name: 'contrasenaNoDebil',
      target: objeto.constructor,
      propertyName: propiedad,
      options: {
        message:
          'La contraseña es DÉBIL: usa al menos 8 caracteres y combina minúsculas, mayúsculas, números o símbolos',
        ...opciones,
      },
      validator: {
        validate: (valor: unknown) =>
          typeof valor === 'string' && evaluarFortaleza(valor) !== 'DEBIL',
      },
    });
  };
}
