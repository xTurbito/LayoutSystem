import { useState } from 'react';
import { useVistaPrevia } from '../hooks/useAgente';
import { mensajeDe } from '../errores';
import type { VistaPrevia } from '../types';

type Fuente = 'borrador' | 'publicada';

const FUENTES: { id: Fuente; label: string }[] = [
  { id: 'borrador', label: 'Con borradores' },
  { id: 'publicada', label: 'Publicada' },
];

function etiquetaDe(vista: VistaPrevia): string {
  const base = vista.version === null ? 'sin versión publicada' : `v${vista.version}`;
  const revisiones = Object.entries(vista.revisiones);
  if (vista.fuente !== 'borrador' || revisiones.length === 0) return base;
  return `${base} + borrador ${revisiones.map(([s, r]) => `${s} r${r}`).join(', ')}`;
}

/** El texto sale del mismo como_prompt() que usa el agente en cada turno: nunca se reconstruye aquí. */
export default function VistaPreviaPanel() {
  const [fuente, setFuente] = useState<Fuente>('borrador');
  const { data, isLoading, isError, error } = useVistaPrevia(fuente, true);

  return (
    <div className="flex min-h-0 flex-col gap-3">
      <div role="radiogroup" aria-label="Qué configuración ver" className="inline-flex w-fit rounded-lg bg-surface-high p-1">
        {FUENTES.map((f) => (
          <button
            key={f.id}
            type="button"
            role="radio"
            aria-checked={fuente === f.id}
            onClick={() => setFuente(f.id)}
            className={`rounded-md px-3 py-1.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:shadow-[var(--focus-ring)] ${
              fuente === f.id ? 'bg-surface text-text shadow-sm' : 'text-secondary hover:text-text'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="h-48 animate-pulse rounded-lg bg-surface-high" />
      ) : isError ? (
        <p className="rounded-lg bg-error-container p-3 text-sm text-error">{mensajeDe(error, 'No se pudo cargar la vista previa.')}</p>
      ) : data ? (
        <figure className="flex min-h-0 flex-col overflow-hidden rounded-lg border border-border">
          <figcaption className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface-container px-3 py-2 text-xs">
            <span className="font-semibold text-text">Lo que lee el agente</span>
            <span className="font-mono text-secondary">{etiquetaDe(data)}</span>
          </figcaption>
          {data.sin_publicar.length > 0 && (
            <p className="border-b border-border bg-info-container px-3 py-2 text-xs text-info">
              Con valor por defecto (nunca publicadas): {data.sin_publicar.join(', ')}
            </p>
          )}
          <pre className="max-h-[60vh] overflow-auto whitespace-pre-wrap break-words bg-surface p-3 font-mono text-[13px] leading-relaxed text-text">
            {data.texto ?? 'El agente no arma texto con esta configuración.'}
          </pre>
        </figure>
      ) : null}
    </div>
  );
}
