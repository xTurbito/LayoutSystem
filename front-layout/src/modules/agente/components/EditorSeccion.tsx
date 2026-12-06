import { useMemo, useState } from 'react';
import { GitMerge, Rocket, RotateCcw, Save, Trash2, TriangleAlert } from 'lucide-react';
import Button from '../../../components/ui/Button';
import ConfirmDialog from '../../../components/ui/ConfirmDialog';
import { camposDe, cuerpoDe, erroresDe, hayCambios } from '../esquema';
import { mensajeDe } from '../errores';
import { formatoFechaHora } from '../formato';
import {
  useDescartarSeccion,
  useGuardarSeccion,
  usePublicarSeccion,
  useRebaseSeccion,
} from '../hooks/useAgenteMutations';
import type { Contenido, EstadoSeccion, SeccionDef } from '../types';
import CampoSeccion from './CampoSeccion';
import PublicarDialog from './PublicarDialog';

interface EditorSeccionProps {
  definicion: SeccionDef;
  estado: EstadoSeccion;
  ultimaVersion: number | null;
  canEdit: boolean;
  canPublish: boolean;
}

type Etiqueta = { texto: string; clase: string };

function etiquetaDe(estado: EstadoSeccion, sinGuardar: boolean): Etiqueta {
  if (sinGuardar) return { texto: 'Cambios sin guardar', clase: 'bg-warning-container text-warning' };
  if (estado.cambios_sin_publicar) return { texto: 'Borrador guardado, sin publicar', clase: 'bg-info-container text-info' };
  if (estado.sin_publicar) return { texto: 'Nunca publicada: el agente usa el valor por defecto', clase: 'bg-surface-high text-secondary' };
  return { texto: 'Igual a lo publicado', clase: 'bg-success-container text-success' };
}

// El padre lo monta con key = sección + revisión: cuando el agente cambia el borrador
// (guardar, descartar, rebase, otra persona) el formulario arranca de nuevo con lo del servidor,
// sin efectos que sincronicen estado.
export default function EditorSeccion({ definicion, estado, ultimaVersion, canEdit, canPublish }: EditorSeccionProps) {
  const inicial = useMemo<Contenido>(
    () => estado.contenido ?? { esquema: definicion.esquema },
    [estado.contenido, definicion.esquema],
  );
  const campos = useMemo(() => camposDe(definicion.json_schema), [definicion.json_schema]);
  const [valores, setValores] = useState<Contenido>(inicial);
  const [publicando, setPublicando] = useState(false);
  const [confirmarDescarte, setConfirmarDescarte] = useState(false);

  const guardar = useGuardarSeccion();
  const descartar = useDescartarSeccion();
  const rebase = useRebaseSeccion();
  const publicar = usePublicarSeccion();

  const sinGuardar = hayCambios(valores, inicial);
  const errores = erroresDe(campos, valores);
  const hayErrores = Object.keys(errores).length > 0;
  const etiqueta = etiquetaDe(estado, sinGuardar);
  const ocupado = guardar.isPending || descartar.isPending || rebase.isPending || publicar.isPending;

  const publicarBloqueadoPor = sinGuardar
    ? 'Guarda tus cambios antes de publicar.'
    : estado.base_desactualizada
      ? 'Primero resuelve el aviso de arriba.'
      : !estado.cambios_sin_publicar
        ? 'No hay cambios guardados que publicar.'
        : null;

  return (
    <section className="bg-surface border border-border rounded-xl shadow-sm">
      <header className="flex flex-col gap-2 border-b border-border p-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h2 className="text-lg font-bold text-text">{definicion.titulo}</h2>
          {definicion.json_schema.description && (
            <p className="text-sm text-secondary">{definicion.json_schema.description}</p>
          )}
          {estado.guardado_en && (
            <p className="mt-1 text-xs text-secondary">
              Borrador guardado por {estado.guardado_por?.nombre ?? 'alguien'} · {formatoFechaHora(estado.guardado_en)}
            </p>
          )}
        </div>
        <span className={`inline-flex w-fit shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${etiqueta.clase}`}>
          {etiqueta.texto}
        </span>
      </header>

      {estado.base_desactualizada && (
        <div role="alert" className="m-4 mb-0 flex flex-col gap-3 rounded-lg border border-warning/40 bg-warning-container p-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex gap-2 text-sm text-text">
            <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden />
            <p>
              Alguien publicó o revirtió esta sección después de que empezaste tu borrador. Revisa la versión {ultimaVersion} en
              el historial; si quieres conservar lo tuyo encima, actualiza la base.
            </p>
          </div>
          {canEdit && (
            <Button
              variant="secondary"
              label="Conservar mis cambios"
              icon={GitMerge}
              disabled={ocupado || sinGuardar}
              title={sinGuardar ? 'Guarda o deshaz tus cambios primero.' : undefined}
              isLoading={rebase.isPending}
              onClick={() => rebase.mutate({ seccion: estado.nombre, revision: estado.revision })}
            />
          )}
        </div>
      )}

      <form
        className="flex flex-col gap-5 p-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!sinGuardar || hayErrores) return;
          guardar.mutate({ seccion: estado.nombre, contenido: cuerpoDe(campos, valores, definicion.esquema), revision: estado.revision });
        }}
      >
        {campos.map((campo) => (
          <CampoSeccion
            key={campo.nombre}
            campo={campo}
            valor={valores[campo.nombre]}
            error={sinGuardar ? errores[campo.nombre] : undefined}
            disabled={!canEdit || ocupado}
            onChange={(valor) => setValores((previos) => ({ ...previos, [campo.nombre]: valor }))}
          />
        ))}

        {canEdit && (
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-4">
            {sinGuardar && (
              <Button type="button" variant="ghost" label="Deshacer" icon={RotateCcw} disabled={ocupado} onClick={() => setValores(inicial)} />
            )}
            {!sinGuardar && estado.cambios_sin_publicar && (
              <Button
                type="button"
                variant="ghost"
                label="Descartar borrador"
                icon={Trash2}
                disabled={ocupado}
                onClick={() => setConfirmarDescarte(true)}
              />
            )}
            <Button
              type="submit"
              variant="secondary"
              label="Guardar borrador"
              icon={Save}
              disabled={!sinGuardar || hayErrores || ocupado}
              isLoading={guardar.isPending}
            />
            {canPublish && (
              <Button
                type="button"
                label="Publicar"
                icon={Rocket}
                disabled={publicarBloqueadoPor !== null || ocupado}
                title={publicarBloqueadoPor ?? undefined}
                onClick={() => setPublicando(true)}
              />
            )}
          </div>
        )}
      </form>

      <PublicarDialog
        open={publicando}
        onClose={() => {
          setPublicando(false);
          publicar.reset();
        }}
        error={publicar.isError ? mensajeDe(publicar.error, 'No se pudo publicar. Revisa el historial antes de volver a intentar.') : null}
        tituloSeccion={definicion.titulo}
        siguiente={(ultimaVersion ?? 0) + 1}
        isLoading={publicar.isPending}
        onPublicar={(nota) =>
          publicar.mutate(
            { seccion: estado.nombre, revision: estado.revision, nota },
            { onSuccess: () => setPublicando(false) },
          )
        }
      />

      <ConfirmDialog
        open={confirmarDescarte}
        onClose={() => setConfirmarDescarte(false)}
        onConfirm={() =>
          descartar.mutate(
            { seccion: estado.nombre, revision: estado.revision },
            { onSettled: () => setConfirmarDescarte(false) },
          )
        }
        title="Descartar el borrador"
        description={`${definicion.titulo} vuelve a quedar como está publicada. Lo guardado en el borrador se pierde.`}
        confirmLabel="Descartar borrador"
        variant="danger"
        isLoading={descartar.isPending}
      />
    </section>
  );
}
