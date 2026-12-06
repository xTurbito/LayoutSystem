import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { History, MessageSquare, ScrollText } from 'lucide-react';
import { mensajeDe } from '../errores';
import { formatoFechaHora } from '../formato';
import { useAgentePermisos, useBorrador, useSecciones, useVersiones } from '../hooks/useAgente';
import ChatPrueba from '../components/ChatPrueba';
import EditorSeccion from '../components/EditorSeccion';
import HistorialVersiones from '../components/HistorialVersiones';
import VistaPreviaPanel from '../components/VistaPreviaPanel';

const PESTANA_HISTORIAL = 'historial';

type Prueba = 'vista' | 'chat';

function Cargando() {
  return (
    <div className="flex flex-col gap-4 animate-pulse">
      <div className="h-10 w-72 rounded bg-surface-high" />
      <div className="h-96 rounded-xl bg-surface-high" />
    </div>
  );
}

export default function AgentePage() {
  const [params, setParams] = useSearchParams();
  const [prueba, setPrueba] = useState<Prueba>('vista');
  const { canEdit, canPublish } = useAgentePermisos();

  const secciones = useSecciones();
  const borrador = useBorrador();

  const nombres = secciones.data?.map((s) => s.nombre) ?? [];
  const pedida = params.get('seccion');
  const activa = pedida === PESTANA_HISTORIAL || (pedida && nombres.includes(pedida)) ? pedida : nombres[0];
  const enHistorial = activa === PESTANA_HISTORIAL;
  const versiones = useVersiones(true);

  if (secciones.isLoading || borrador.isLoading) return <Cargando />;

  const fallo = secciones.error ?? borrador.error;
  if (fallo || !secciones.data || !borrador.data) {
    return (
      <div role="alert" className="rounded-xl border border-border bg-surface p-6">
        <p className="font-bold text-text">No se pudo leer la configuración del agente.</p>
        <p className="mt-1 text-sm text-secondary">{mensajeDe(fallo, 'Revisa que el agente esté encendido y vuelve a cargar.')}</p>
      </div>
    );
  }

  const definicion = secciones.data.find((s) => s.nombre === activa);
  const estado = definicion ? borrador.data.secciones[definicion.nombre] : undefined;
  const ultima = borrador.data.ultima_version;
  const vigente = versiones.data?.[0];
  const titulos = Object.fromEntries(secciones.data.map((s) => [s.nombre, s.titulo]));
  const pestanas = [
    ...secciones.data.map((s) => ({
      id: s.nombre,
      label: s.titulo,
      pendiente: borrador.data.secciones[s.nombre]?.cambios_sin_publicar ?? false,
    })),
    { id: PESTANA_HISTORIAL, label: 'Historial', pendiente: false },
  ];

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold text-text">Agente</h1>
        <p className="text-sm text-secondary">
          {ultima === null
            ? 'Todavía no hay una versión publicada: el agente usa los valores por defecto.'
            : `El agente usa la versión ${ultima}${vigente ? `, publicada el ${formatoFechaHora(vigente.publicada_en)}` : ''}`}
        </p>
      </header>

      <nav role="tablist" aria-label="Secciones del agente" className="flex gap-1 overflow-x-auto border-b border-border">
        {pestanas.map((p) => (
          <button
            key={p.id}
            type="button"
            role="tab"
            aria-selected={activa === p.id}
            onClick={() => setParams({ seccion: p.id }, { replace: true })}
            className={`relative flex shrink-0 items-center gap-2 px-3 pb-2.5 pt-1 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:shadow-[var(--focus-ring)] ${
              activa === p.id
                ? 'text-primary after:absolute after:inset-x-0 after:-bottom-px after:h-0.5 after:bg-primary'
                : 'text-secondary hover:text-text'
            }`}
          >
            {p.id === PESTANA_HISTORIAL && <History className="h-4 w-4" aria-hidden />}
            {p.label}
            {p.pendiente && <span className="h-2 w-2 rounded-full bg-info" aria-label="con borrador sin publicar" />}
          </button>
        ))}
      </nav>

      {enHistorial ? (
        versiones.isLoading ? (
          <Cargando />
        ) : (
          <HistorialVersiones versiones={versiones.data ?? []} titulos={titulos} canPublish={canPublish} />
        )
      ) : (
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_26rem]">
          {definicion && estado ? (
            <EditorSeccion
              key={`${definicion.nombre}-${estado.revision}`}
              definicion={definicion}
              estado={estado}
              ultimaVersion={ultima}
              canEdit={canEdit}
              canPublish={canPublish}
            />
          ) : (
            <p className="text-sm text-secondary">Esta sección no tiene estado en el agente.</p>
          )}

          <aside className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4 shadow-sm xl:sticky xl:top-4">
            <div role="tablist" aria-label="Probar el agente" className="flex gap-1">
              {(
                [
                  { id: 'vista', label: 'Vista previa', icon: ScrollText },
                  { id: 'chat', label: 'Chat de prueba', icon: MessageSquare },
                ] as const
              ).map(({ id, label, icon: Icono }) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={prueba === id}
                  onClick={() => setPrueba(id)}
                  className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:shadow-[var(--focus-ring)] ${
                    prueba === id ? 'bg-primary/10 text-primary' : 'text-secondary hover:text-text'
                  }`}
                >
                  <Icono className="h-4 w-4" aria-hidden />
                  {label}
                </button>
              ))}
            </div>
            {/* El chat se queda montado al cambiar a vista previa: así no se pierde la conversación. */}
            <div hidden={prueba !== 'vista'}>{prueba === 'vista' && <VistaPreviaPanel />}</div>
            <div hidden={prueba !== 'chat'}>
              <ChatPrueba canChat={canEdit} />
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
