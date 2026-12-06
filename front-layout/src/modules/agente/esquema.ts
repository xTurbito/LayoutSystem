// El agente describe cada sección con un JSON Schema (Pydantic model_json_schema()).
// Aquí se convierte en campos de formulario: es el editor genérico de RESPALDO del contrato.
// Las listas de texto tienen su editor; lo que no sabe pintar (objetos anidados) se edita como JSON crudo.

export interface JsonSchema {
  type?: string;
  title?: string;
  description?: string;
  properties?: Record<string, JsonSchema>;
  required?: string[];
  enum?: unknown[];
  anyOf?: JsonSchema[];
  $ref?: string;
  $defs?: Record<string, JsonSchema>;
  minLength?: number;
  maxLength?: number;
  minimum?: number;
  maximum?: number;
  items?: JsonSchema;
  maxItems?: number;
  minItems?: number;
  /** Mínimo de elementos que el agente exige solo al publicar (un borrador puede tener menos). */
  'x-minimo-al-publicar'?: number;
  additionalProperties?: boolean | JsonSchema;
  default?: unknown;
}

export type TipoCampo = 'texto' | 'textoLargo' | 'entero' | 'numero' | 'booleano' | 'opciones' | 'lista' | 'json';

export interface Campo {
  nombre: string;
  titulo: string;
  descripcion?: string;
  tipo: TipoCampo;
  requerido: boolean;
  minLength?: number;
  maxLength?: number;
  minimo?: number;
  maximo?: number;
  opciones?: string[];
  /** Solo listas de texto. */
  maximoItems?: number;
  maxLengthItem?: number;
  minimoAlPublicar?: number;
}

/** Textos con tope mayor a este se editan en un textarea. */
const TEXTO_LARGO_DESDE = 200;

/** Campo de control del motor: número de esquema de la sección. No lo edita la persona. */
const CAMPO_ESQUEMA = 'esquema';

function resolver(schema: JsonSchema, raiz: JsonSchema): JsonSchema {
  if (schema.$ref?.startsWith('#/$defs/')) {
    const nombre = schema.$ref.slice('#/$defs/'.length);
    return raiz.$defs?.[nombre] ?? schema;
  }
  return schema;
}

/** `X | None` llega como anyOf con un null: el campo es opcional y se usa la otra rama. */
function sinNulo(schema: JsonSchema): JsonSchema {
  const ramas = schema.anyOf?.filter((r) => r.type !== 'null');
  return ramas?.length === 1 ? { ...ramas[0], title: schema.title, description: schema.description } : schema;
}

function tipoDe(schema: JsonSchema): TipoCampo {
  if (schema.enum) return 'opciones';
  switch (schema.type) {
    case 'string':
      return (schema.maxLength ?? Infinity) > TEXTO_LARGO_DESDE ? 'textoLargo' : 'texto';
    case 'integer':
      return 'entero';
    case 'number':
      return 'numero';
    case 'boolean':
      return 'booleano';
    case 'array':
      return 'lista';
    default:
      return 'json';
  }
}

export function camposDe(schema: JsonSchema): Campo[] {
  const requeridos = new Set(schema.required ?? []);
  return Object.entries(schema.properties ?? {})
    .filter(([nombre]) => nombre !== CAMPO_ESQUEMA)
    .map(([nombre, original]) => {
      const prop = resolver(sinNulo(original), schema);
      const tipo = tipoDe(prop);
      return {
        nombre,
        titulo: original.title ?? prop.title ?? nombre,
        descripcion: original.description ?? prop.description,
        tipo,
        requerido: requeridos.has(nombre),
        minLength: prop.minLength,
        maxLength: prop.maxLength,
        minimo: prop.minimum,
        maximo: prop.maximum,
        opciones: tipo === 'opciones' ? prop.enum?.map(String) : undefined,
        maximoItems: tipo === 'lista' ? prop.maxItems : undefined,
        maxLengthItem: tipo === 'lista' ? prop.items?.maxLength : undefined,
        minimoAlPublicar: tipo === 'lista' ? prop['x-minimo-al-publicar'] : undefined,
      };
    });
}

/**
 * Validación de forma para avisar mientras se escribe. La que manda es la del agente
 * (incluye la regla de montos): un 422 CONTENIDO_INVALIDO siempre puede llegar.
 */
export function erroresDe(campos: Campo[], contenido: Record<string, unknown>): Record<string, string> {
  const errores: Record<string, string> = {};
  for (const campo of campos) {
    const valor = contenido[campo.nombre];
    const vacio = valor === undefined || valor === null || valor === '';
    if (vacio) {
      if (campo.requerido) errores[campo.nombre] = 'Es obligatorio.';
      continue;
    }
    if (campo.tipo === 'lista' && Array.isArray(valor)) {
      if (campo.maximoItems !== undefined && valor.length > campo.maximoItems)
        errores[campo.nombre] = `Máximo ${campo.maximoItems} elementos.`;
      else if (
        campo.maxLengthItem !== undefined &&
        valor.some((item) => typeof item === 'string' && item.length > campo.maxLengthItem!)
      )
        errores[campo.nombre] = `Cada elemento admite máximo ${campo.maxLengthItem} caracteres.`;
      continue;
    }
    if (typeof valor === 'string') {
      if (campo.minLength !== undefined && valor.length < campo.minLength)
        errores[campo.nombre] = `Mínimo ${campo.minLength} caracteres.`;
      else if (campo.maxLength !== undefined && valor.length > campo.maxLength)
        errores[campo.nombre] = `Máximo ${campo.maxLength} caracteres.`;
    }
    if (typeof valor === 'number') {
      if (campo.minimo !== undefined && valor < campo.minimo) errores[campo.nombre] = `Mínimo ${campo.minimo}.`;
      else if (campo.maximo !== undefined && valor > campo.maximo) errores[campo.nombre] = `Máximo ${campo.maximo}.`;
    }
  }
  return errores;
}

/**
 * Cuerpo que se guarda: solo claves del esquema (nunca arrastra claves viejas del borrador),
 * con el número de esquema vigente. En las listas se recortan los textos y se quitan los vacíos.
 */
export function cuerpoDe(campos: Campo[], valores: Record<string, unknown>, esquema: number): Record<string, unknown> {
  const cuerpo: Record<string, unknown> = { [CAMPO_ESQUEMA]: esquema };
  for (const campo of campos) {
    const valor = valores[campo.nombre];
    if (valor === undefined) continue;
    cuerpo[campo.nombre] =
      campo.tipo === 'lista' && Array.isArray(valor)
        ? valor.map((item) => (typeof item === 'string' ? item.trim() : item)).filter((item) => item !== '')
        : valor;
  }
  return cuerpo;
}

function canonico(valor: unknown): unknown {
  if (Array.isArray(valor)) return valor.map(canonico);
  if (valor && typeof valor === 'object') {
    return Object.fromEntries(
      Object.keys(valor as Record<string, unknown>)
        .sort()
        .map((k) => [k, canonico((valor as Record<string, unknown>)[k])]),
    );
  }
  return valor;
}

/** Compara contenido sin importar el orden de las claves (el agente las ordena al guardar). */
export function hayCambios(a: unknown, b: unknown): boolean {
  return JSON.stringify(canonico(a)) !== JSON.stringify(canonico(b));
}
