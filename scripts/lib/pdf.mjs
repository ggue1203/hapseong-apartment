// 원본 PDF에서 쪽 글자·그림을 꺼내는 도구 (스크립트 전용)
import * as mupdf from 'mupdf';
import fs from 'node:fs';

export function openPdf(path) {
  return mupdf.Document.openDocument(fs.readFileSync(path), 'application/pdf');
}

/** 쪽마다 { text, images: [{ y, png }] } — 그림은 위→아래 순서 */
export function readPages(doc) {
  const out = [];
  for (let i = 0; i < doc.countPages(); i++) {
    const page = doc.loadPage(i);
    const st = page.toStructuredText('preserve-images');
    const images = [];
    st.walk({
      onImageBlock(bbox, _m, img) {
        images.push({ y: bbox[1], x: bbox[0], png: img.toPixmap().asPNG(), w: img.getWidth(), h: img.getHeight() });
      },
    });
    images.sort((a, b) => a.y - b.y || a.x - b.x);
    out.push({ text: st.asText(), images });
  }
  return out;
}

/** 쪽의 글자 줄을 위치와 함께: [{ x, y, x1, text }] */
export function pageLines(doc, i) {
  const st = doc.loadPage(i).toStructuredText();
  const lines = [];
  let cur = null;
  st.walk({
    beginLine(bbox) { cur = { x: bbox[0], y: bbox[1], x1: bbox[2], text: '' }; },
    onChar(c) { if (cur) cur.text += c; },
    endLine() { if (cur && cur.text.trim()) lines.push({ ...cur, text: cur.text.trim() }); cur = null; },
  });
  return lines;
}
