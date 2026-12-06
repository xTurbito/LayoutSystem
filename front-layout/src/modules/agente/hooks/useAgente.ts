import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../../context/AuthContext';
import { ModuleAction, hasAction } from '../../../types';
import { agenteApi } from '../api';

export const RUTA_AGENTE = '/agente';

export const CLAVES_AGENTE = {
  secciones: ['agente', 'secciones'] as const,
  borrador: ['agente', 'borrador'] as const,
  versiones: ['agente', 'versiones'] as const,
  vistaPrevia: (fuente: 'borrador' | 'publicada') => ['agente', 'vista-previa', fuente] as const,
};

/** Todo lo que el agente pueda haber cambiado tras guardar, publicar o revertir. */
export const CLAVES_A_REFRESCAR = [CLAVES_AGENTE.borrador, CLAVES_AGENTE.versiones, ['agente', 'vista-previa']];

export function useSecciones() {
  // Las secciones las registra el fork en código: no cambian mientras la página está abierta.
  return useQuery({ queryKey: CLAVES_AGENTE.secciones, queryFn: agenteApi.secciones, staleTime: Infinity });
}

export function useBorrador() {
  return useQuery({ queryKey: CLAVES_AGENTE.borrador, queryFn: agenteApi.borrador });
}

export function useVersiones(enabled: boolean) {
  return useQuery({ queryKey: CLAVES_AGENTE.versiones, queryFn: agenteApi.versiones, enabled });
}

export function useVistaPrevia(fuente: 'borrador' | 'publicada', enabled: boolean) {
  return useQuery({
    queryKey: CLAVES_AGENTE.vistaPrevia(fuente),
    queryFn: () => agenteApi.vistaPrevia({ fuente }),
    enabled,
  });
}

export function useAgentePermisos() {
  const { user } = useAuth();
  const modulo = user?.role.modules.find((m) => m.route === RUTA_AGENTE);
  const acciones = modulo?.actions ?? 0;
  return {
    canEdit: hasAction(acciones, ModuleAction.Edit),
    canPublish: hasAction(acciones, ModuleAction.Publish),
  };
}
