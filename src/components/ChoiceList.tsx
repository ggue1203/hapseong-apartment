type Props = {
  label: string;
  options: string[];
  picked: number | null;
  onPick: (i: number) => void;
  answerIndex?: number; // 채점 후에만
  grid?: boolean; // 폰: 2열 작은 보기
};

export function ChoiceList({ label, options, picked, onPick, answerIndex, grid }: Props) {
  const graded = answerIndex !== undefined;
  return (
    <fieldset className={`choices${grid ? ' choices-grid' : ''}`}>
      <legend className="field-label">{label}</legend>
      {options.map((o, i) => {
        let cls = 'choice';
        if (graded && i === answerIndex) cls += ' choice-ok';
        else if (graded && i === picked) cls += ' choice-bad';
        else if (!graded && i === picked) cls += ' choice-on';
        return (
          <button key={i} type="button" className={cls} onClick={() => !graded && onPick(i)} aria-pressed={i === picked} disabled={graded && i !== answerIndex && i !== picked}>
            <span className="choice-text">{o}</span>
          </button>
        );
      })}
    </fieldset>
  );
}
