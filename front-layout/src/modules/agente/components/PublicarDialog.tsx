import { useState } from 'react';
import { Rocket } from 'lucide-react';
import Button from '../../../components/ui/Button';
import ModalShell from '../../../components/ui/ModalShell';
import Textarea from '../../../components/ui/Textarea';
import { MAXIMO_NOTA } from '../formato';

interface PublicarDialogProps {
  open: boolean;
  onClose: () => void;
  onPublicar: (nota: string | null) => void;
  isLoading: boolean;
  /** Mensaje del agente si publicar falló: el diálogo sigue abierto para leerlo. */
  error?: string | null;
  tituloSeccion: string;
  /** Número de la versión que se va a crear. */
  siguiente: number;
}

// El formulario solo existe mientras el diálogo está abierto: la nota arranca vacía cada vez
// sin sincronizarla con un efecto.
function FormularioPublicar({ onClose, onPublicar, isLoading, siguiente, error }: Omit<PublicarDialogProps, 'open' | 'tituloSeccion'>) {
  const [nota, setNota] = useState('');

  return (
    <div className="flex flex-col gap-3">
      <div>
        <Textarea
          label="Nota (opcional)"
          rows={2}
          maxLength={MAXIMO_NOTA}
          placeholder="Ej. Horario de diciembre"
          value={nota}
          onChange={(e) => setNota(e.target.value)}
        />
        <p className="mt-1 text-xs text-secondary">
          Queda en el historial. Si algo sale mal, puedes volver a una versión anterior desde ahí.
        </p>
      </div>
      {error && (
        <p role="alert" className="rounded-lg border border-error/40 bg-error/10 p-3 text-sm font-semibold text-error">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="secondary" label="Cancelar" onClick={onClose} disabled={isLoading} />
        <Button
          type="button"
          label={`Publicar versión ${siguiente}`}
          onClick={() => onPublicar(nota.trim() || null)}
          isLoading={isLoading}
        />
      </div>
    </div>
  );
}

export default function PublicarDialog({ open, onClose, tituloSeccion, ...resto }: PublicarDialogProps) {
  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title={`Publicar ${tituloSeccion}`}
      description="La versión nueva lleva esta sección como la editaste y el resto como está publicado. El agente la usa desde que la publiques."
      icon={<Rocket className="w-5 h-5" />}
    >
      {open && <FormularioPublicar onClose={onClose} {...resto} />}
    </ModalShell>
  );
}
