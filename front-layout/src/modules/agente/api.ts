import { apiClient } from '../../api/client';
import type {
  Contenido,
  EstadoBorrador,
  EstadoSeccion,
  RespuestaChat,
  SeccionDef,
  Version,
  VersionResumen,
  VistaPrevia,
} from './types';

const BASE = '/api/agente';

export const agenteApi = {
  secciones: () => apiClient.get<SeccionDef[]>(`${BASE}/secciones`).then((r) => r.data),
  borrador: () => apiClient.get<EstadoBorrador>(`${BASE}/borrador`).then((r) => r.data),
  versiones: () => apiClient.get<VersionResumen[]>(`${BASE}/versiones`).then((r) => r.data),
  version: (numero: number) => apiClient.get<Version>(`${BASE}/versiones/${numero}`).then((r) => r.data),

  guardar: (seccion: string, contenido: Contenido, revisionBase: number) =>
    apiClient
      .put<EstadoSeccion>(`${BASE}/borrador/${seccion}`, { contenido, revision_base: revisionBase })
      .then((r) => r.data),
  descartar: (seccion: string, revisionBase: number) =>
    apiClient
      .post<EstadoSeccion>(`${BASE}/borrador/${seccion}/descartar`, { revision_base: revisionBase })
      .then((r) => r.data),
  rebase: (seccion: string, revisionBase: number) =>
    apiClient
      .post<EstadoSeccion>(`${BASE}/borrador/${seccion}/rebase`, { revision_base: revisionBase })
      .then((r) => r.data),
  publicar: (seccion: string, revision: number, nota: string | null) =>
    apiClient
      .post<VersionResumen>(`${BASE}/secciones/${seccion}/publicar`, { revision, nota })
      .then((r) => r.data),
  revertir: (numero: number, versionBase: number, nota: string | null) =>
    apiClient
      .post<VersionResumen>(`${BASE}/versiones/${numero}/revertir`, { version_base: versionBase, nota })
      .then((r) => r.data),

  vistaPrevia: (params: { fuente: 'borrador' | 'publicada' }) =>
    apiClient.get<VistaPrevia>(`${BASE}/vista-previa`, { params }).then((r) => r.data),

  // El chat pasa por un DTO de .NET (no es passthrough): sus claves van en camelCase.
  chat: (sessionId: string, mensaje: string) =>
    apiClient.post<RespuestaChat>(`${BASE}/chat`, { sessionId, mensaje }).then((r) => r.data),
  reiniciarChat: (sessionId: string) =>
    apiClient.post<{ ok: boolean }>(`${BASE}/chat/${sessionId}/reiniciar`).then((r) => r.data),
};
