import { useEffect, useRef, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { RotateCcw, SendHorizontal } from 'lucide-react';
import Button from '../../../components/ui/Button';
import { agenteApi } from '../api';
import { CODIGOS, codigoDe, mensajeDe } from '../errores';
import { MAXIMO_MENSAJE } from '../formato';
import type { RespuestaChat } from '../types';

type Mensaje =
  | { id: number; de: 'persona'; texto: string }
  | { id: number; de: 'agente'; texto: string; meta: RespuestaChat }
  | { id: number; de: 'error'; texto: string };

/** Omit que respeta cada rama de la unión (el Omit normal la aplana y pierde `meta`). */
type SinId<T> = T extends unknown ? Omit<T, 'id'> : never;

function nuevaSesion() {
  return crypto.randomUUID();
}

function contexto(meta: RespuestaChat): string {
  const version = meta.version === null ? 'sin versión' : `v${meta.version}`;
  const revisiones = Object.entries(meta.revisiones).map(([s, r]) => `${s} r${r}`);
  return revisiones.length > 0 ? `${version} + ${revisiones.join(', ')}` : version;
}

/**
 * Conversación de prueba contra el agente con los borradores encima. La sesión vive en el agente
 * (en memoria y aislada de los leads reales); aquí solo se guarda su id.
 */
export default function ChatPrueba({ canChat }: { canChat: boolean }) {
  const [sesion, setSesion] = useState(nuevaSesion);
  const [mensajes, setMensajes] = useState<Mensaje[]>([]);
  const [texto, setTexto] = useState('');
  const siguienteId = useRef(0);
  const fin = useRef<HTMLDivElement>(null);

  const agregar = (m: SinId<Mensaje>) =>
    setMensajes((previos) => [...previos, { ...m, id: siguienteId.current++ } as Mensaje]);

  const enviar = useMutation({
    mutationFn: (mensaje: string) => agenteApi.chat(sesion, mensaje),
    onSuccess: (respuesta) => agregar({ de: 'agente', texto: respuesta.respuesta, meta: respuesta }),
    onError: (error) =>
      agregar({
        de: 'error',
        texto:
          codigoDe(error) === CODIGOS.chatDesactivado
            ? 'El chat de prueba está apagado en este agente.'
            : mensajeDe(error, 'El agente no respondió. Intenta de nuevo.'),
      }),
  });

  const reiniciar = useMutation({
    mutationFn: () => agenteApi.reiniciarChat(sesion),
    // Aunque el agente falle al borrar, la conversación de esta pantalla arranca de cero con otra sesión.
    onSettled: () => {
      setMensajes([]);
      setSesion(nuevaSesion());
    },
  });

  useEffect(() => {
    fin.current?.scrollIntoView({ block: 'end' });
  }, [mensajes.length, enviar.isPending]);

  const mandar = () => {
    const limpio = texto.trim();
    if (!limpio || enviar.isPending) return;
    agregar({ de: 'persona', texto: limpio });
    setTexto('');
    enviar.mutate(limpio);
  };

  if (!canChat) {
    return <p className="text-sm text-secondary">Necesitas permiso de edición en Agente para usar el chat de prueba.</p>;
  }

  return (
    <div className="flex min-h-0 flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-secondary">Usa los borradores guardados. Las acciones reales (agendar, avisar) se simulan.</p>
        <Button
          variant="ghost"
          label="Reiniciar"
          icon={RotateCcw}
          disabled={mensajes.length === 0 || reiniciar.isPending}
          onClick={() => reiniciar.mutate()}
        />
      </div>

      <div className="flex h-[50vh] min-h-64 flex-col gap-3 overflow-y-auto rounded-lg border border-border bg-bg/50 p-3" aria-live="polite">
        {mensajes.length === 0 && (
          <p className="m-auto max-w-60 text-center text-sm text-secondary">
            Escribe como lo haría un cliente por WhatsApp.
          </p>
        )}
        {mensajes.map((m) =>
          m.de === 'persona' ? (
            <p key={m.id} className="max-w-[85%] self-end whitespace-pre-wrap rounded-2xl rounded-br-sm bg-primary px-3 py-2 text-sm text-on-primary">
              {m.texto}
            </p>
          ) : m.de === 'agente' ? (
            <div key={m.id} className="flex max-w-[85%] flex-col gap-1 self-start">
              <p className="whitespace-pre-wrap rounded-2xl rounded-bl-sm border border-border bg-surface px-3 py-2 text-sm text-text">
                {m.texto}
              </p>
              <p className="px-1 font-mono text-[11px] text-secondary">
                {contexto(m.meta)}
                {m.meta.herramientas_simuladas.length > 0 && ` · simulado: ${m.meta.herramientas_simuladas.join(', ')}`}
              </p>
            </div>
          ) : (
            <p key={m.id} role="alert" className="self-center rounded-lg bg-error-container px-3 py-2 text-xs text-error">
              {m.texto}
            </p>
          ),
        )}
        {enviar.isPending && <p className="self-start px-1 text-xs text-secondary">El agente está escribiendo…</p>}
        <div ref={fin} />
      </div>

      <form
        className="flex items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          mandar();
        }}
      >
        <label htmlFor="chat-prueba-mensaje" className="sr-only">Mensaje</label>
        <textarea
          id="chat-prueba-mensaje"
          rows={2}
          maxLength={MAXIMO_MENSAJE}
          value={texto}
          placeholder="Hola, ¿qué horarios tienen?"
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              mandar();
            }
          }}
          className="block min-h-11 w-full resize-none rounded-md border border-border bg-surface px-3 py-2 text-sm text-text shadow-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
        />
        <Button type="submit" label="Enviar" icon={SendHorizontal} disabled={!texto.trim() || enviar.isPending} />
      </form>
    </div>
  );
}
