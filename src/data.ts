import drugsJson from '../data/drugs.json';
import drugExamsJson from '../data/drug-exams.json';
import basicsJson from '../data/basics.json';
import basicExamsJson from '../data/basic-exams.json';
import type { Basic, BasicCategory, Drug, Exam } from './types';

export const drugs = drugsJson as Drug[];
export const drugExams = drugExamsJson as Exam[];
export const basics = basicsJson as Basic[];
export const basicExams = basicExamsJson as Exam[];
export const exams: Exam[] = [...drugExams, ...basicExams];

const basicMap = new Map(basics.map(b => [b.id, b]));
export const basicById = (id: string) => basicMap.get(id);

export const CATEGORY_LABEL: Record<BasicCategory, string> = {
  heterocycle: '헤테로사이클', aminoacid: '아미노산', nucleic: '핵산', organic: '유기화합물', peptide: '펩타이드',
};
export const CATEGORIES: BasicCategory[] = ['heterocycle', 'aminoacid', 'nucleic', 'organic', 'peptide'];

/** 기초 구조 이름으로 인정할 답 */
export const basicAnswers = (b: Basic) => [b.name, ...b.aliases];

const drugMap = new Map(drugs.map(d => [d.id, d]));
export const drugById = (id: string) => drugMap.get(id);

export const chapters: { no: number; title: string; ids: string[] }[] = [];
for (const d of drugs) {
  let c = chapters.find(x => x.no === d.chapter);
  if (!c) { c = { no: d.chapter, title: d.chapterTitle, ids: [] }; chapters.push(c); }
  c.ids.push(d.id);
}

export const imageUrl = (image: string) => import.meta.env.BASE_URL + image;

/** 약물 이름으로 인정할 답 목록 */
export const drugAnswers = (d: Drug) => [d.name, d.nameKo, ...d.aliases];

/** 타겟·질환 보기 후보: 같은 장은 '가까운' 보기 */
export function drugPool(d: Drug, field: 'target' | 'disease') {
  return drugs
    .filter(x => x.id !== d.id && x[field] && x[field] !== d[field])
    .map(x => ({ text: x[field], near: x.chapter === d.chapter }));
}
