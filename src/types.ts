export type Drug = {
  id: string;
  chapter: number;
  chapterTitle: string;
  name: string;
  nameKo: string;
  aliases: string[];
  target: string;
  disease: string;
  structClass?: string;
  image: string;
  redrawn: boolean;
};

export type BasicCategory = 'heterocycle' | 'aminoacid' | 'nucleic' | 'organic' | 'peptide';

export type Basic = {
  id: string;
  category: BasicCategory;
  name: string;
  answer: string;
  aliases: string[];
  code3?: string;
  code1?: string;
  sequence?: string;
  smiles: string;
  image: string;
};

export type QuestionMode = 'drug-id' | 'basic-name' | 'basic-draw' | 'peptide-draw';

export type ExamItem = { no: number; ref: string; mode: QuestionMode; prompt?: string };
export type Exam = { id: string; title: string; kind: 'drug' | 'basic'; items: ExamItem[] };
