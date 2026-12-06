import { useState } from 'react';
import Input from '../../../components/ui/Input';
import Select from '../../../components/ui/Select';
import Switch from '../../../components/ui/Switch';
import Textarea from '../../../components/ui/Textarea';
import type { Campo } from '../esquema';
import ListaSeccion from './ListaSeccion';

interface CampoSeccionProps {
  campo: Campo;
  valor: unknown;
  error?: string;
  disabled: boolean;
  onChange: (valor: unknown) => void;
}

function Contador({ valor, maximo }: { valor: string; maximo: number }) {
  const cerca = valor.length > maximo * 0.9;
  return (
    <span className={`text-xs tabular-nums ${cerca ? 'text-warning font-semibold' : 'text-secondary'}`}>
      {valor.length} / {maximo}
    </span>
  );
}

/** Listas y objetos anidados: se editan como JSON y solo se aplican cuando el texto es JSON válido. */
function CampoJson({ campo, valor, disabled, onChange }: CampoSeccionProps) {
  const [texto, setTexto] = useState(() => JSON.stringify(valor ?? null, null, 2));
  const [invalido, setInvalido] = useState(false);

  return (
    <Textarea
      label={campo.titulo}
      name={campo.nombre}
      rows={8}
      className="font-mono text-sm"
      value={texto}
      disabled={disabled}
      disclaimer={campo.descripcion}
      errorMessage={invalido ? 'No es JSON válido: no se aplica hasta corregirlo.' : undefined}
      onChange={(e) => {
        setTexto(e.target.value);
        try {
          onChange(JSON.parse(e.target.value));
          setInvalido(false);
        } catch {
          setInvalido(true);
        }
      }}
    />
  );
}

export default function CampoSeccion(props: CampoSeccionProps) {
  const { campo, valor, error, disabled, onChange } = props;

  switch (campo.tipo) {
    case 'texto':
    case 'textoLargo': {
      const texto = typeof valor === 'string' ? valor : '';
      const comun = {
        label: campo.titulo,
        name: campo.nombre,
        value: texto,
        disabled,
        errorMessage: error,
        maxLength: campo.maxLength,
        onChange: (e: { target: { value: string } }) => onChange(e.target.value),
      };
      return (
        <div className="flex flex-col gap-1">
          {campo.tipo === 'textoLargo' ? <Textarea rows={6} autoAjustar {...comun} /> : <Input {...comun} />}
          <div className="flex items-start justify-between gap-3">
            <p className="text-xs text-secondary">{campo.descripcion}</p>
            {campo.maxLength !== undefined && <Contador valor={texto} maximo={campo.maxLength} />}
          </div>
        </div>
      );
    }
    case 'entero':
    case 'numero':
      return (
        <Input
          label={campo.titulo}
          name={campo.nombre}
          inputKind={campo.tipo === 'entero' ? 'integer' : 'decimal'}
          value={typeof valor === 'number' ? String(valor) : ''}
          disabled={disabled}
          disclaimer={campo.descripcion}
          errorMessage={error}
          onChange={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))}
        />
      );
    case 'booleano':
      return (
        <Switch
          label={campo.titulo}
          checked={valor === true}
          disabled={disabled}
          onChange={(e) => onChange(e.target.checked)}
        />
      );
    case 'opciones':
      return (
        <Select
          label={campo.titulo}
          name={campo.nombre}
          value={typeof valor === 'string' ? valor : ''}
          disabled={disabled}
          disclaimer={campo.descripcion}
          error={error}
          onChange={(e) => onChange(e.target.value || null)}
        >
          {!campo.requerido && <option value="">Sin definir</option>}
          {campo.opciones?.map((opcion) => (
            <option key={opcion} value={opcion}>
              {opcion}
            </option>
          ))}
        </Select>
      );
    case 'lista':
      return <ListaSeccion campo={campo} valor={valor} error={error} disabled={disabled} onChange={onChange} />;
    default:
      return <CampoJson {...props} />;
  }
}
