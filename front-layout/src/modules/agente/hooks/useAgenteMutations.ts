import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { agenteApi } from '../api';
import { CODIGOS, codigoDe, mensajeDe } from '../errores';
import type { Contenido } from '../types';
import { CLAVES_A_REFRESCAR } from './useAgente';

function useRefrescar() {
  const queryClient = useQueryClient();
  return () => CLAVES_A_REFRESCAR.forEach((queryKey) => queryClient.invalidateQueries({ queryKey }));
}

export function useGuardarSeccion() {
  const refrescar = useRefrescar();
  return useMutation({
    mutationFn: ({ seccion, contenido, revision }: { seccion: string; contenido: Contenido; revision: number }) =>
      agenteApi.guardar(seccion, contenido, revision),
    onSuccess: () => {
      toast.success('Borrador guardado.');
      refrescar();
    },
    onError: (error) => {
      toast.error(mensajeDe(error, 'No se pudo guardar el borrador.'));
      // Otra persona guardó antes: se relee para mostrar lo que hay ahora.
      if (codigoDe(error) === CODIGOS.borradorDesactualizado) refrescar();
    },
  });
}

export function useDescartarSeccion() {
  const refrescar = useRefrescar();
  return useMutation({
    mutationFn: ({ seccion, revision }: { seccion: string; revision: number }) => agenteApi.descartar(seccion, revision),
    onSuccess: () => {
      toast.success('Borrador descartado. La sección quedó como está publicada.');
      refrescar();
    },
    onError: (error) => {
      toast.error(mensajeDe(error, 'No se pudo descartar el borrador.'));
      refrescar();
    },
  });
}

export function useRebaseSeccion() {
  const refrescar = useRefrescar();
  return useMutation({
    mutationFn: ({ seccion, revision }: { seccion: string; revision: number }) => agenteApi.rebase(seccion, revision),
    onSuccess: () => {
      toast.success('Tu borrador ahora parte de la versión publicada actual.');
      refrescar();
    },
    onError: (error) => {
      toast.error(mensajeDe(error, 'No se pudo actualizar el borrador.'));
      refrescar();
    },
  });
}

export function usePublicarSeccion() {
  const refrescar = useRefrescar();
  return useMutation({
    mutationFn: ({ seccion, revision, nota }: { seccion: string; revision: number; nota: string | null }) =>
      agenteApi.publicar(seccion, revision, nota),
    onSuccess: (version) => {
      toast.success(`Versión ${version.numero} publicada. El agente ya la usa.`);
      refrescar();
    },
    // Publicar nunca se reintenta: si falla (o se perdió la respuesta) se relee el estado real.
    onError: (error) => {
      toast.error(mensajeDe(error, 'No se pudo publicar. Revisa el historial antes de volver a intentar.'));
      refrescar();
    },
  });
}

export function useRevertir() {
  const refrescar = useRefrescar();
  return useMutation({
    mutationFn: ({ numero, versionBase, nota }: { numero: number; versionBase: number; nota: string | null }) =>
      agenteApi.revertir(numero, versionBase, nota),
    onSuccess: (version) => {
      toast.success(`Versión ${version.numero} publicada con el contenido de la ${version.revierte_a}.`);
      refrescar();
    },
    onError: (error) => {
      toast.error(mensajeDe(error, 'No se pudo revertir. Revisa el historial antes de volver a intentar.'));
      refrescar();
    },
  });
}
