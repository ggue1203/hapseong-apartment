import { imageUrl } from '../data';

type Props = { options: { id: string; image: string }[]; picked: number | null; onPick: (i: number) => void; answerIndex?: number };

export function StructureChoice({ options, picked, onPick, answerIndex }: Props) {
  const graded = answerIndex !== undefined;
  return (
    <div className="struct-choices" role="group" aria-label="구조 고르기">
      {options.map((o, i) => {
        let cls = 'struct-choice';
        if (graded && i === answerIndex) cls += ' choice-ok';
        else if (graded && i === picked) cls += ' choice-bad';
        else if (!graded && i === picked) cls += ' choice-on';
        return (
          <button key={o.id} type="button" className={cls} onClick={() => !graded && onPick(i)} aria-pressed={i === picked}>
            <span className="struct-choice-no">{i + 1}</span>
            <img src={imageUrl(o.image)} alt={`보기 ${i + 1}`} draggable={false} />
          </button>
        );
      })}
    </div>
  );
}
