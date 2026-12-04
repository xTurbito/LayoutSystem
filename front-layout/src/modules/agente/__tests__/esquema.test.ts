import { describe, expect, it } from 'vitest';
import { camposDe, erroresDe, hayCambios, type JsonSchema } from '../esquema';

// Lo que hoy manda Jisa en GET /secciones (Pydantic model_json_schema()).
const AGENTE: JsonSchema = {
  type: 'object',
  title: 'Agente',
  additionalProperties: false,
  properties: {
    esquema: { title: 'Esquema', type: 'integer' },
    nombre_asistente: { title: 'Nombre Asistente', type: 'string', minLength: 1, maxLength: 60 },
    instrucciones: { title: 'Instrucciones', type: 'string', minLength: 1, maxLength: 4000 },
  },
  required: ['esquema', 'nombre_asistente', 'instrucciones'],
};

describe('camposDe', () => {
  it('turns the schema into editable fields and hides the version field', () => {
    const campos = camposDe(AGENTE);

    expect(campos.map((c) => c.nombre)).toEqual(['nombre_asistente', 'instrucciones']);
    expect(campos[0]).toMatchObject({ titulo: 'Nombre Asistente', tipo: 'texto', requerido: true, minLength: 1, maxLength: 60 });
    expect(campos[1]).toMatchObject({ tipo: 'textoLargo', maxLength: 4000 });
  });

  it('maps numbers, booleans, enums and optional fields', () => {
    const campos = camposDe({
      type: 'object',
      properties: {
        minutos: { type: 'integer', minimum: 5, maximum: 120, description: 'Antes de pasar a un asesor' },
        tono: { $ref: '#/$defs/Tono' },
        activo: { type: 'boolean' },
        saludo: { anyOf: [{ type: 'string', maxLength: 80 }, { type: 'null' }], default: null },
      },
      required: ['minutos', 'tono', 'activo'],
      $defs: { Tono: { enum: ['formal', 'cercano'], type: 'string' } },
    });

    expect(campos).toEqual([
      expect.objectContaining({ nombre: 'minutos', tipo: 'entero', minimo: 5, maximo: 120, descripcion: 'Antes de pasar a un asesor' }),
      expect.objectContaining({ nombre: 'tono', tipo: 'opciones', opciones: ['formal', 'cercano'] }),
      expect.objectContaining({ nombre: 'activo', tipo: 'booleano' }),
      expect.objectContaining({ nombre: 'saludo', tipo: 'texto', requerido: false, maxLength: 80 }),
    ]);
  });

  it('falls back to raw JSON for lists and nested objects', () => {
    const campos = camposDe({
      type: 'object',
      properties: { faq: { type: 'array', items: { type: 'object' } } },
    });

    expect(campos[0]).toMatchObject({ nombre: 'faq', tipo: 'json', titulo: 'faq' });
  });
});

describe('erroresDe', () => {
  const campos = camposDe(AGENTE);

  it('reports empty required fields and lengths, keyed by field', () => {
    const errores = erroresDe(campos, { esquema: 1, nombre_asistente: '', instrucciones: 'x'.repeat(4001) });

    expect(errores).toEqual({
      nombre_asistente: 'Es obligatorio.',
      instrucciones: 'Máximo 4000 caracteres.',
    });
  });

  it('has no errors for valid content', () => {
    expect(erroresDe(campos, { esquema: 1, nombre_asistente: 'Jisa', instrucciones: 'Saluda.' })).toEqual({});
  });
});

describe('hayCambios', () => {
  it('ignores key order', () => {
    expect(hayCambios({ a: 1, b: { c: 2, d: 3 } }, { b: { d: 3, c: 2 }, a: 1 })).toBe(false);
  });

  it('detects a changed value', () => {
    expect(hayCambios({ a: 'Jisa' }, { a: 'Ana' })).toBe(true);
  });
});
