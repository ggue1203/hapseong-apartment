// RDKit으로 SMILES → SVG (스크립트 전용)
import initRDKitModule from '@rdkit/rdkit';

let RDKit;
export async function initDraw() { RDKit ??= await initRDKitModule(); return RDKit; }

const BLACK = Object.fromEntries([0, 1, 5, 6, 7, 8, 9, 11, 15, 16, 17, 35, 53].map(z => [z, [0, 0, 0]]));

export function smilesToSvg(smiles, { width = 420, height = 320, attach = false } = {}) {
  const mol = RDKit.get_mol(smiles);
  if (!mol || !mol.is_valid()) throw new Error('SMILES 오류: ' + smiles);
  try {
    const svg = mol.get_svg_with_highlights(JSON.stringify({
      width, height, bondLineWidth: 2, padding: 0.05, addStereoAnnotation: false,
      clearBackground: false, minFontSize: 15, atomColourPalette: BLACK, dummiesAreAttachments: attach,
    }));
    return svg.replace(/<\?xml[^>]*>\s*/, '');
  } finally { mol.delete(); }
}

/** 피셔 투영: { top, rows: [[left, right, kind?]], bottom } */
export function fischerSvg({ top, rows, bottom }) {
  const W = 300, step = 46, x = 150, y0 = 40;
  const H = y0 + step * (rows.length + 1) + 30;
  const t = (tx, ty, s, anchor = 'middle') => `<text x="${tx}" y="${ty}" text-anchor="${anchor}" dominant-baseline="central" font-family="sans-serif" font-size="20">${s}</text>`;
  let body = t(x, y0 - 6, top);
  rows.forEach(([l, r, kind], i) => {
    const y = y0 + step * (i + 1);
    body += `<line x1="${x}" y1="${y - step + 12}" x2="${x}" y2="${y + (i === rows.length - 1 ? step - 12 : 0)}" stroke="#000" stroke-width="2"/>`;
    if (kind === 'carbonyl') {
      body += `<line x1="${x}" y1="${y - 3}" x2="${x + 46}" y2="${y - 3}" stroke="#000" stroke-width="2"/><line x1="${x}" y1="${y + 3}" x2="${x + 46}" y2="${y + 3}" stroke="#000" stroke-width="2"/>`;
      body += t(x + 60, y, 'O', 'middle');
    } else {
      body += `<line x1="${x - 50}" y1="${y}" x2="${x + 50}" y2="${y}" stroke="#000" stroke-width="2"/>`;
      body += t(x - 58, y, l, 'end') + t(x + 58, y, r, 'start');
    }
  });
  body += t(x, y0 + step * (rows.length + 1), bottom);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${body}</svg>`;
}
