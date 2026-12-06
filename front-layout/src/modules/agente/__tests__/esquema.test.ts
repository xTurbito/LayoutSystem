import { describe, expect, it } from 'vitest';
import { camposDe, cuerpoDe, erroresDe, hayCambios, type JsonSchema } from '../esquema';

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

// Esquema 2 del agente: ejemplos es una lista con minimo solo al publicar.
const AGENTE_2: JsonSchema = {
  type: 'object',
  additionalProperties: false,
  properties: {
    esquema: { type: 'integer' },
    nombre_asistente: { title: 'Nombre del asistente', type: 'string', minLength: 1, maxLength: 60 },
    quienes_somos: { title: 'Quiénes somos', type: 'string', maxLength: 300, default: '' },
    ejemplos: {
      title: 'Ejemplos de respuesta',
      type: 'array',
      items: { type: 'string', minLength: 1, maxLength: 600 },
      maxItems: 5,
      'x-minimo-al-publicar': 3,
    },
  },
  required: ['esquema', 'nombre_asistente'],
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

  it('maps an array property to a list field with its limits', () => {
    const campo = camposDe(AGENTE_2).find((c) => c.nombre === 'ejemplos');

    expect(campo).toMatchObject({ tipo: 'lista', maximoItems: 5, maxLengthItem: 600, minimoAlPublicar: 3 });
  });

  it('keeps raw JSON for arrays whose items are not strings', () => {
    const campos = camposDe({
      type: 'object',
      properties: {
        objetos: { type: 'array', items: { type: 'object' } },
        referencia: { type: 'array', items: { $ref: '#/$defs/Par' } },
        sinItems: { type: 'array' },
        textos: { type: 'array', items: { $ref: '#/$defs/Txt' } },
      },
      $defs: { Par: { type: 'object', properties: { a: { type: 'string' } } }, Txt: { type: 'string', maxLength: 10 } },
    });

    expect(campos.map((c) => c.tipo)).toEqual(['json', 'json', 'json', 'lista']);
    expect(campos[3]).toMatchObject({ maxLengthItem: 10 });
  });

  it('exposes the item label from x-etiqueta-item with a generic default', () => {
    const campos = camposDe({
      type: 'object',
      properties: {
        con: { type: 'array', items: { type: 'string' }, 'x-etiqueta-item': 'Ejemplo' },
        sin: { type: 'array', items: { type: 'string' } },
      },
    });

    expect(campos[0]).toMatchObject({ tipo: 'lista', etiquetaItem: 'Ejemplo' });
    expect(campos[1]).toMatchObject({ tipo: 'lista', etiquetaItem: 'Elemento' });
  });

  it('keeps raw JSON for other unknown types', () => {
    const campos = camposDe({ type: 'object', properties: { extra: { type: 'object' } } });

    expect(campos[0]).toMatchObject({ nombre: 'extra', tipo: 'json' });
  });
});

describe('cuerpoDe', () => {
  const campos = camposDe(AGENTE_2);

  it('drops keys outside the schema, forces the current esquema, trims lists and keeps other fields', () => {
    const cuerpo = cuerpoDe(
      campos,
      {
        esquema: 1,
        instrucciones: 'viejo',
        otra: 'x',
        nombre_asistente: 'Jisa',
        quienes_somos: 'Somos',
        ejemplos: ['  Hola  ', '', '   ', 'Adios'],
      },
      2,
    );

    expect(cuerpo).toEqual({ esquema: 2, nombre_asistente: 'Jisa', quienes_somos: 'Somos', ejemplos: ['Hola', 'Adios'] });
  });

  it('omits fields without value', () => {
    expect(cuerpoDe(campos, { nombre_asistente: 'Jisa' }, 2)).toEqual({ esquema: 2, nombre_asistente: 'Jisa' });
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

  it('flags list items too long and too many items, but not too few', () => {
    const lista = camposDe(AGENTE_2);
    const base = { esquema: 2, nombre_asistente: 'Jisa' };

    expect(erroresDe(lista, { ...base, ejemplos: ['x'.repeat(601)] })).toHaveProperty('ejemplos');
    expect(erroresDe(lista, { ...base, ejemplos: ['a', 'b', 'c', 'd', 'e', 'f'] })).toHaveProperty('ejemplos');
    expect(erroresDe(lista, { ...base, ejemplos: ['a', 'b'] })).toEqual({});
    expect(erroresDe(lista, base)).toEqual({});
  });

  it('validates lists on the normalized rows (trimmed, blanks dropped)', () => {
    const lista = camposDe(AGENTE_2);
    const base = { esquema: 2, nombre_asistente: 'Jisa' };
    const padded = `  ${'x'.repeat(600)}  `;

    expect(erroresDe(lista, { ...base, ejemplos: [padded] })).toEqual({});
    expect(erroresDe(lista, { ...base, ejemplos: [` ${'x'.repeat(601)} `] })).toHaveProperty('ejemplos');
    expect(erroresDe(lista, { ...base, ejemplos: ['a', 'b', 'c', 'd', 'e', '', '  '] })).toEqual({});
  });

  it('flags a required list with only blank rows', () => {
    const lista = camposDe({
      type: 'object',
      properties: { items: { type: 'array', items: { type: 'string' } } },
      required: ['items'],
    });

    expect(erroresDe(lista, { items: ['', '  '] })).toEqual({ items: 'Es obligatorio.' });
    expect(erroresDe(lista, { items: [' a '] })).toEqual({});
  });

  it('agrees with cuerpoDe on the normalized rows', () => {
    const lista = camposDe(AGENTE_2);
    const filas = ['  a ', '', ' b', '   ', 'c', 'd', 'e', 'f'];
    const enviado = cuerpoDe(lista, { ejemplos: filas }, 2).ejemplos as string[];

    expect(enviado).toEqual(['a', 'b', 'c', 'd', 'e', 'f']);
    expect(erroresDe(lista, { nombre_asistente: 'J', ejemplos: filas })).toHaveProperty('ejemplos');
    expect(erroresDe(lista, { nombre_asistente: 'J', ejemplos: enviado.slice(0, 5) })).toEqual({});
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
