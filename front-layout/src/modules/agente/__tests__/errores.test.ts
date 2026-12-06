import { AxiosError, AxiosHeaders } from 'axios';
import { describe, expect, it } from 'vitest';
import { codigoDe, mensajeDe } from '../errores';

function rechazo(status: number, data: unknown) {
  const error = new AxiosError('fail');
  error.response = { status, data, statusText: '', headers: {}, config: { headers: new AxiosHeaders() } };
  return error;
}

describe('errores del agente', () => {
  it('reads the contract shape {codigo, mensaje}', () => {
    const error = rechazo(409, { codigo: 'BORRADOR_DESACTUALIZADO', mensaje: 'Alguien más guardó.' });

    expect(codigoDe(error)).toBe('BORRADOR_DESACTUALIZADO');
    expect(mensajeDe(error, 'fallback')).toBe('Alguien más guardó.');
  });

  it('falls back when the body is not the contract shape', () => {
    const error = rechazo(400, { title: 'One or more validation errors occurred.' });

    expect(codigoDe(error)).toBeNull();
    expect(mensajeDe(error, 'No se pudo guardar.')).toBe('No se pudo guardar.');
  });

  it('falls back for errors without a response', () => {
    expect(codigoDe(new Error('x'))).toBeNull();
    expect(mensajeDe(new Error('x'), 'Sin conexión.')).toBe('Sin conexión.');
  });
});
