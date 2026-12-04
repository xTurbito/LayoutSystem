import axios from 'axios';

// Los rechazos del agente (y del proxy) llegan como {codigo, mensaje}: codigo es estable para
// decidir en pantalla, mensaje es para la persona. No es la forma {message} del resto del panel,
// por eso este módulo no usa getApiError.

export const CODIGOS = {
  borradorDesactualizado: 'BORRADOR_DESACTUALIZADO',
  versionDesactualizada: 'VERSION_DESACTUALIZADA',
  sinCambios: 'SIN_CAMBIOS',
  contenidoInvalido: 'CONTENIDO_INVALIDO',
  chatDesactivado: 'CHAT_DESACTIVADO',
} as const;

function cuerpo(error: unknown): { codigo?: unknown; mensaje?: unknown } | null {
  if (!axios.isAxiosError(error)) return null;
  const data = error.response?.data;
  return data && typeof data === 'object' ? (data as { codigo?: unknown; mensaje?: unknown }) : null;
}

export function codigoDe(error: unknown): string | null {
  const codigo = cuerpo(error)?.codigo;
  return typeof codigo === 'string' ? codigo : null;
}

export function mensajeDe(error: unknown, fallback: string): string {
  const mensaje = cuerpo(error)?.mensaje;
  return typeof mensaje === 'string' && mensaje ? mensaje : fallback;
}
