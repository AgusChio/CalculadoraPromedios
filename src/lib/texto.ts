export function mensajeError(error: unknown): string {
  const texto = error instanceof Error ? error.message : "No se pudo completar.";
  return texto.replace(/^Uncaught Error:\s*/i, "");
}

export function mensajeAuth(error: {
  error: string;
  minimumLength?: number;
  maximumLength?: number;
  retryAfterMs?: number;
  cause?: unknown;
}): string {
  switch (error.error) {
    case "USERNAME_TAKEN":
      return "Ese usuario ya existe.";
    case "USERNAME_TOO_SHORT":
      return `El usuario tiene que tener al menos ${error.minimumLength} caracteres.`;
    case "USERNAME_TOO_LONG":
      return `El usuario puede tener hasta ${error.maximumLength} caracteres.`;
    case "USERNAME_HAS_SURROUNDING_WHITESPACE":
      return "El usuario no puede empezar ni terminar con espacios.";
    case "USERNAME_HAS_INVALID_CHARACTERS":
      return "El usuario tiene caracteres que no se pueden usar.";
    case "PASSWORD_TOO_SHORT":
      return `La contraseña tiene que tener al menos ${error.minimumLength} caracteres.`;
    case "PASSWORD_TOO_LONG":
      return `La contraseña puede tener hasta ${error.maximumLength} caracteres.`;
    case "PASSWORD_HAS_SURROUNDING_WHITESPACE":
      return "La contraseña no puede empezar ni terminar con espacios.";
    case "PASSWORD_TOO_COMMON":
      return "Esa contraseña es demasiado común. Elegí otra.";
    case "USER_NOT_FOUND":
    case "INVALID_CREDENTIALS":
      return "Usuario o contraseña incorrectos.";
    case "RATE_LIMITED":
      return `Demasiados intentos. Esperá ${Math.ceil((error.retryAfterMs ?? 1000) / 1000)} segundos.`;
    case "NOT_LOGGED_IN":
      return "La sesión terminó. Volvé a entrar.";
    case "OTHER_ERROR": {
      const causa = textoDe(error.cause);
      if (causa.includes("Ya hay una cuenta")) {
        return "Ya hay una cuenta creada. Entrá con tu usuario y contraseña.";
      }
      return "No se pudo completar. Probá de nuevo.";
    }
    default:
      return "No se pudo completar.";
  }
}

function textoDe(causa: unknown): string {
  if (causa instanceof Error) return causa.message;
  if (typeof causa === "object" && causa && "message" in causa) {
    const message = causa.message;
    if (typeof message === "string") return message;
  }
  return "";
}

export function tandas<T>(items: T[], tamano: number): T[][] {
  const grupos: T[][] = [];
  for (let i = 0; i < items.length; i += tamano) grupos.push(items.slice(i, i + tamano));
  return grupos;
}
