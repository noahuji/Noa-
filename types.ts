
export enum QuestionType {
  MULTIPLE_CHOICE = 'MULTIPLE_CHOICE',
  SHORT_EXPLANATION = 'SHORT_EXPLANATION',
  CONCEPT_MATCHING = 'CONCEPT_MATCHING',
  TRUE_FALSE = 'TRUE_FALSE'
}

export type MaterialCategory = 'article_critique' | 'lesson_summary' | 'lesson_presentation' | 'concept_list';

export interface ConceptPair {
  id: string;
  concept: string;
  definition: string;
}

export interface Question {
  id: string;
  type: QuestionType;
  question: string;
  options?: string[]; 
  pairs?: ConceptPair[]; // להתאמת מושגים
  correctAnswer: string;
  explanation: string;
  points: number;
}

export interface Exam {
  id: string;
  title: string;
  questions: Question[];
  createdAt: number;
}

export interface Material {
  id: string;
  name: string;
  content: string;
  category: MaterialCategory;
  lessonNumber?: number;
  type: 'text' | 'file';
  createdAt: number;
}
