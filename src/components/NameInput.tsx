import { forwardRef } from 'react';

type Props = {
  label: string;
  value: string;
  onChange: (v: string) => void;
  onEnter?: () => void;
  disabled?: boolean;
  state?: 'ok' | 'bad' | 'none';
  placeholder?: string;
  short?: boolean;
};

export const NameInput = forwardRef<HTMLInputElement, Props>(function NameInput(
  { label, value, onChange, onEnter, disabled, state = 'none', placeholder, short }, ref,
) {
  return (
    <label className={`field field-${state}${short ? ' field-short' : ''}`}>
      <span className="field-label">{label}</span>
      <input
        ref={ref}
        value={value}
        onChange={e => onChange(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); onEnter?.(); } }}
        disabled={disabled}
        placeholder={placeholder}
        autoCapitalize="off"
        autoCorrect="off"
        autoComplete="off"
        spellCheck={false}
        enterKeyHint="next"
      />
    </label>
  );
});
