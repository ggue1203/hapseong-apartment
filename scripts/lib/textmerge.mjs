// 줄 바꿈으로 끊긴 글을 원본 두 개를 맞대서 진짜 띄어쓰기만 살려 합친다.
// 한 원본에서 줄이 바뀐 자리(joint)가 다른 원본에서는 줄 안에 있으면 그쪽의 띄어쓰기 여부를 따른다.

/** lines → { chars: string[], before: ('space'|'joint'|'none')[] } */
export function toSpec(lines) {
  const chars = [], before = [];
  lines.forEach((line, li) => {
    const t = line.trim();
    let pending = li > 0 && chars.length ? 'joint' : 'none';
    for (const c of t) {
      if (/\s/.test(c)) { if (pending !== 'joint') pending = 'space'; continue; }
      chars.push(c); before.push(pending); pending = 'none';
    }
  });
  return { chars, before };
}

const HANGUL = /[가-힣]/;

export function render({ chars, before }) {
  let s = '';
  chars.forEach((c, k) => {
    const b = before[k];
    if (b === 'space') s += ' ';
    else if (b === 'joint') s += HANGUL.test(chars[k - 1]) && HANGUL.test(c) ? '' : ' ';
    s += c;
  });
  return s;
}

/** 여러 원본(각각 줄 배열)을 합친다. 글자가 다르면 null */
export function mergeSources(sources) {
  const specs = sources.map(toSpec);
  const base = specs[0].chars.join('');
  if (specs.some(s => s.chars.join('') !== base)) return null;
  const before = specs[0].chars.map((_, k) => {
    const v = specs.map(s => s.before[k]);
    if (v.includes('space')) return 'space';
    if (v.every(x => x === 'joint')) return 'joint';
    return 'none';
  });
  return render({ chars: specs[0].chars, before });
}

export const joinLines = lines => render(toSpec(lines));
