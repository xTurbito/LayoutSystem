import type { JsonSchema } from './esquema';

// Espejo del contrato /panel/config del agente. El proxy .NET no traduce nada:
// las claves llegan en snake_case tal como las manda el agente.

export type Contenido = Record<string, unknown>;

export interface Autor {
  id: string | null;
  nombre: string | null;
}

export interface SeccionDef {
  nombre: string;
  titulo: string;
  esquema: number;
  json_schema: JsonSchema;
}

export interface EstadoSeccion {
  nombre: string;
  /** El borrador si existe; si no, lo publicado (o el default si nunca se publicó). */
  contenido: Contenido | null;
  revision: number;
  huella_base: string | null;
  cambios_sin_publicar: boolean;
  /** Alguien publicó o revirtió esta sección después de empezar el borrador: publicar da 409 hasta el rebase. */
  base_desactualizada: boolean;
  sin_publicar: boolean;
  guardado_por: Autor | null;
  guardado_en: string | null;
}

export interface EstadoBorrador {
  ultima_version: number | null;
  secciones: Record<string, EstadoSeccion>;
}

export interface VersionResumen {
  numero: number;
  huella: string;
  nota: string | null;
  revierte_a: number | null;
  secciones_cambiadas: string[];
  publicada_por: Autor | null;
  publicada_en: string;
}

export interface Version extends VersionResumen {
  secciones: Record<string, { esquema: number; contenido: Contenido }>;
}

export interface VistaPrevia {
  fuente: 'borrador' | 'publicada' | 'version';
  version: number | null;
  revisiones: Record<string, number>;
  sin_publicar: string[];
  texto: string | null;
}

export interface RespuestaChat {
  respuesta: string;
  version: number | null;
  revisiones: Record<string, number>;
  herramientas_simuladas: string[];
}
