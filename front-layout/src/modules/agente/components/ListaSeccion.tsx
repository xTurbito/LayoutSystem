import { Plus, Trash2 } from 'lucide-react';
import Button from '../../../components/ui/Button';
import FormField from '../../../components/ui/FormField';
import Textarea from '../../../components/ui/Textarea';
import type { Campo } from '../esquema';

interface ListaSeccionProps {
  campo: Campo;
  valor: unknown;
  error?: string;
  disabled: boolean;
  onChange: (valor: string[]) => void;
}

function Contador({ valor, maximo }: { valor: string; maximo: number }) {
  const cerca = valor.length > maximo * 0.9;
  return (
    <span className={`text-xs tabular-nums ${cerca ? 'text-warning font-semibold' : 'text-secondary'}`}>
      {valor.length} / {maximo}
    </span>
  );
}

/** Lista de textos con agregar/quitar. El mínimo para publicar es solo una guía: guardar acepta menos. */
export default function ListaSeccion({ campo, valor, error, disabled, onChange }: ListaSeccionProps) {
  const items = Array.isArray(valor) ? valor.map((item) => (typeof item === 'string' ? item : '')) : [];
  const lleno = campo.maximoItems !== undefined && items.length >= campo.maximoItems;
  const minimo = campo.minimoAlPublicar;
  const etiqueta = campo.etiquetaItem ?? 'Elemento';
  const etiquetaMin = etiqueta.toLowerCase();
  // Las filas vacías no se guardan: no cuentan para el mínimo.
  const validos = items.filter((item) => item.trim() !== '').length;

  return (
    <FormField label={undefined} disclaimer={campo.descripcion} error={error}>
      <fieldset className="flex flex-col gap-3" disabled={disabled}>
        <legend className="mb-2 text-sm font-bold text-text">{campo.titulo}</legend>
        {items.map((item, i) => (
          <div key={i} className="flex flex-col gap-1">
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <Textarea
                  name={`${campo.nombre}-${i}`}
                  aria-label={`${etiqueta} ${i + 1}`}
                  // Crece con el texto (hasta 600 caracteres) para leerlo sin scroll; rows es el respaldo
                  // en navegadores sin field-sizing.
                  rows={4}
                  className="field-sizing-content min-h-24 max-h-96"
                  maxLength={campo.maxLengthItem}
                  value={item}
                  disabled={disabled}
                  onChange={(e) => onChange(items.map((previo, j) => (j === i ? e.target.value : previo)))}
                />
              </div>
              <Button
                type="button"
                variant="ghost"
                label=""
                icon={Trash2}
                aria-label={`Quitar ${etiquetaMin} ${i + 1}`}
                disabled={disabled}
                onClick={() => onChange(items.filter((_, j) => j !== i))}
              />
            </div>
            {campo.maxLengthItem !== undefined && (
              <div className="text-right">
                <Contador valor={item} maximo={campo.maxLengthItem} />
              </div>
            )}
          </div>
        ))}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button
            type="button"
            variant="secondary"
            label={`Agregar ${etiquetaMin}`}
            icon={Plus}
            disabled={disabled || lleno}
            onClick={() => onChange([...items, ''])}
          />
          {minimo !== undefined && (
            <p className={`text-xs ${validos < minimo ? 'text-warning font-semibold' : 'text-secondary'}`}>
              Mínimo {minimo} para publicar (tienes {validos}).
            </p>
          )}
        </div>
      </fieldset>
    </FormField>
  );
}
