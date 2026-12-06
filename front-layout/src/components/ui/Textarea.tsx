import type { TextareaHTMLAttributes } from 'react';
import FormField from './FormField';

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  containerClassName?: string;
  disclaimer?: string;
  errorMessage?: string;
  /** Crece con el texto (de ~4 lineas a max-h-96) para leerlo sin scroll interno. Apagado por defecto;
   * en navegadores sin `field-sizing` queda el alto de `rows`. */
  autoAjustar?: boolean;
}

export default function Textarea({
  name,
  label,
  className = '',
  containerClassName = '',
  disclaimer,
  errorMessage,
  rows = 4,
  autoAjustar = false,
  ...rest
}: TextareaProps) {
  const borderClasses = errorMessage
    ? 'border-error focus-visible:border-error focus-visible:shadow-[var(--focus-ring-error)]'
    : 'border-border focus-visible:border-primary';
  const ajuste = autoAjustar ? 'field-sizing-content min-h-24 max-h-96' : '';

  return (
    <FormField label={label} name={name} disclaimer={disclaimer} error={errorMessage} className={containerClassName}>
      <textarea
        id={name}
        name={name}
        rows={rows}
        aria-invalid={errorMessage ? true : undefined}
        aria-describedby={errorMessage && name ? `${name}-error` : undefined}
        className={`block w-full material-control resize-y py-2.5 px-3 placeholder:text-secondary/75 material-state disabled:cursor-not-allowed disabled:opacity-60 ${borderClasses} ${ajuste} ${className}`}
        {...rest}
      />
    </FormField>
  );
}
