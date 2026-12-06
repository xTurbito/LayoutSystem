import { useState } from 'react';
import { Undo2 } from 'lucide-react';
import Button from '../../../components/ui/Button';
import ConfirmDialog from '../../../components/ui/ConfirmDialog';
import ResponsiveTable, { type ResponsiveTableColumn } from '../../../components/ui/ResponsiveTable';
import { formatoFechaHora } from '../formato';
import { useRevertir } from '../hooks/useAgenteMutations';
import type { VersionResumen } from '../types';

interface HistorialVersionesProps {
  versiones: VersionResumen[];
  titulos: Record<string, string>;
  canPublish: boolean;
}

export default function HistorialVersiones({ versiones, titulos, canPublish }: HistorialVersionesProps) {
  const [aRevertir, setARevertir] = useState<number | null>(null);
  const revertir = useRevertir();
  const vigente = versiones[0]?.numero;

  const columnas: ResponsiveTableColumn<VersionResumen>[] = [
    {
      id: 'version',
      header: 'Versión',
      mobileRole: 'primary',
      cell: (v) => (
        <div className="flex items-center gap-2">
          <span className="font-bold text-text tabular-nums">v{v.numero}</span>
          {v.numero === vigente && (
            <span className="rounded-full bg-success-container px-2 py-0.5 text-xs font-bold text-success">En uso</span>
          )}
        </div>
      ),
    },
    {
      id: 'cambio',
      header: 'Qué cambió',
      mobileLabel: 'Qué cambió',
      cell: (v) =>
        v.revierte_a !== null ? (
          <span className="text-sm font-semibold text-accent">Regresa al contenido de la v{v.revierte_a}</span>
        ) : (
          <span className="text-sm text-text">
            {v.secciones_cambiadas.map((s) => titulos[s] ?? s).join(', ') || '—'}
          </span>
        ),
    },
    {
      id: 'cuando',
      header: 'Cuándo',
      mobileLabel: 'Cuándo',
      cell: (v) => <span className="whitespace-nowrap">{formatoFechaHora(v.publicada_en)}</span>,
    },
    { id: 'quien', header: 'Quién', mobileLabel: 'Quién', cell: (v) => v.publicada_por?.nombre ?? '—' },
    {
      id: 'nota',
      header: 'Nota',
      mobileLabel: 'Nota',
      cell: (v) => <span className="text-sm text-secondary">{v.nota ?? '—'}</span>,
    },
  ];

  if (canPublish) {
    columnas.push({
      id: 'acciones',
      header: '',
      mobileRole: 'actions',
      className: 'w-32',
      cell: (v) =>
        v.numero === vigente ? null : (
          <div className="flex justify-end">
            <Button
              variant="secondary"
              label="Revertir"
              icon={Undo2}
              title={`Publicar de nuevo el contenido de la v${v.numero}`}
              onClick={() => setARevertir(v.numero)}
            />
          </div>
        ),
    });
  }

  return (
    <section className="bg-surface border border-border rounded-xl overflow-hidden shadow-sm">
      <div className="p-4 border-b border-border">
        <p className="text-sm text-secondary">
          Cada versión guarda la configuración completa del agente. Revertir publica una versión nueva con ese contenido;
          los borradores en curso se conservan.
        </p>
      </div>
      <div className="bg-bg/50 px-2 py-2 sm:px-4">
        <ResponsiveTable
          data={versiones}
          columns={columnas}
          getRowKey={(v) => String(v.numero)}
          emptyState={<p className="py-8 text-center text-sm text-secondary">Todavía no se publica ninguna versión.</p>}
        />
      </div>

      <ConfirmDialog
        open={aRevertir !== null}
        onClose={() => setARevertir(null)}
        onConfirm={() => {
          if (aRevertir === null || vigente === undefined) return;
          revertir.mutate(
            { numero: aRevertir, versionBase: vigente, nota: null },
            { onSettled: () => setARevertir(null) },
          );
        }}
        title={`Volver a la v${aRevertir ?? ''}`}
        description={`Se publica la v${(vigente ?? 0) + 1} con el contenido de la v${aRevertir ?? ''}. El agente la usa de inmediato.`}
        confirmLabel="Revertir"
        isLoading={revertir.isPending}
      />
    </section>
  );
}
