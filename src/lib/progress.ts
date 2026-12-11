import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface QuestionRecord {
  attempts: number;
  correct: number;
  lastCorrect: boolean;
  lastSeen: number;
}

interface ProgressState {
  lessonsDone: Record<string, boolean>;
  questions: Record<string, QuestionRecord>;
  casesDone: Record<string, number>;
  markLesson: (id: string, done: boolean) => void;
  recordAnswer: (qid: string, correct: boolean) => void;
  recordCase: (id: string, score: number) => void;
  reset: () => void;
}

export const useProgress = create<ProgressState>()(
  persist(
    (set) => ({
      lessonsDone: {},
      questions: {},
      casesDone: {},
      markLesson: (id, done) => set((s) => ({ lessonsDone: { ...s.lessonsDone, [id]: done } })),
      recordAnswer: (qid, correct) =>
        set((s) => {
          const prev = s.questions[qid] ?? { attempts: 0, correct: 0, lastCorrect: false, lastSeen: 0 };
          return {
            questions: {
              ...s.questions,
              [qid]: {
                attempts: prev.attempts + 1,
                correct: prev.correct + (correct ? 1 : 0),
                lastCorrect: correct,
                lastSeen: Date.now(),
              },
            },
          };
        }),
      recordCase: (id, score) => set((s) => ({ casesDone: { ...s.casesDone, [id]: Math.max(score, s.casesDone[id] ?? 0) } })),
      reset: () => set({ lessonsDone: {}, questions: {}, casesDone: {} }),
    }),
    { name: 'syspath-progress-v2' }
  )
);
