const FECHA_HORA = new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium', timeStyle: 'short' });

export function formatoFechaHora(iso: string | null | undefined): string {
  if (!iso) return '';
  const fecha = new Date(iso);
  return Number.isNaN(fecha.getTime()) ? '' : FECHA_HORA.format(fecha);
}

/** Tope de la nota de publicar y revertir en el agente (MAX_NOTA). */
export const MAXIMO_NOTA = 500;

/** Tope de un mensaje del chat de prueba en el agente (max_message_length). */
export const MAXIMO_MENSAJE = 4000;
