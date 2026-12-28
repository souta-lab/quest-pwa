import type { ExamRecord } from "./study";

/** 学習履歴エクスポートの入力。worker の Answer 型の部分集合（依存を逆転させない）。 */
export type HistoryAnswerInput = {
  questionId: string;
  subject: string;
  at: number;
  correct: boolean;
  option: string | null;
  hint: boolean;
  forgot: boolean;
  first: boolean;
  dueReview: boolean;
  xp: number;
  learning: number;
  difficulty: number;
  excluded?: boolean;
  topic?: string;
  practiceKind?: string;
  activeMs?: number;
  errorKind?: string;
  courseLesson?: string;
};

export type HistoryRow = {
  answeredAt: string;
  subject: string;
  subjectName: string;
  questionId: string;
  topic: string;
  correct: boolean;
  firstAttempt: boolean;
  hintUsed: boolean;
  forgot: boolean;
  dueReview: boolean;
  excluded: boolean;
  selectedOption: string | null;
  difficulty: number;
  xp: number;
  learning: number;
  activeMs: number | null;
  practiceKind: string | null;
  errorKind: string | null;
  courseLesson: string | null;
};

export type HistoryExport = {
  format: "quest-history-export";
  version: 1;
  exportedAt: string;
  summary: {
    totalAnswers: number;
    correctAnswers: number;
    accuracy: number | null;
    firstAnswerAt: string | null;
    lastAnswerAt: string | null;
    bySubject: {
      subject: string;
      subjectName: string;
      answered: number;
      correct: number;
      accuracy: number | null;
    }[];
  };
  answers: HistoryRow[];
  examRecords: ExamRecord[];
};

export function buildHistoryExport(input: {
  answers: HistoryAnswerInput[];
  examRecords: ExamRecord[];
  subjectNames: Record<string, string>;
  exportedAt?: number;
}): HistoryExport {
  const exportedAt = input.exportedAt ?? Date.now();
  const name = (id: string) => input.subjectNames[id] ?? id;
  const sorted = [...input.answers].sort((a, b) => a.at - b.at);
  const rows: HistoryRow[] = sorted.map((a) => ({
    answeredAt: new Date(a.at).toISOString(),
    subject: a.subject,
    subjectName: name(a.subject),
    questionId: a.questionId,
    topic: a.topic ?? "",
    correct: a.correct,
    firstAttempt: a.first,
    hintUsed: a.hint,
    forgot: a.forgot,
    dueReview: a.dueReview,
    excluded: !!a.excluded,
    selectedOption: a.option,
    difficulty: a.difficulty,
    xp: a.xp,
    learning: a.learning,
    activeMs: a.activeMs ?? null,
    practiceKind: a.practiceKind ?? null,
    errorKind: a.errorKind ?? null,
    courseLesson: a.courseLesson ?? null,
  }));
  const bySubjectMap = new Map<string, { answered: number; correct: number }>();
  for (const r of rows) {
    const e = bySubjectMap.get(r.subject) ?? { answered: 0, correct: 0 };
    e.answered += 1;
    if (r.correct) e.correct += 1;
    bySubjectMap.set(r.subject, e);
  }
  const correct = rows.filter((r) => r.correct).length;
  return {
    format: "quest-history-export",
    version: 1,
    exportedAt: new Date(exportedAt).toISOString(),
    summary: {
      totalAnswers: rows.length,
      correctAnswers: correct,
      accuracy: rows.length ? correct / rows.length : null,
      firstAnswerAt: rows.length ? rows[0].answeredAt : null,
      lastAnswerAt: rows.length ? rows[rows.length - 1].answeredAt : null,
      bySubject: [...bySubjectMap.entries()].map(([subject, e]) => ({
        subject,
        subjectName: name(subject),
        answered: e.answered,
        correct: e.correct,
        accuracy: e.answered ? e.correct / e.answered : null,
      })),
    },
    answers: rows,
    examRecords: input.examRecords,
  };
}

export const historyCsvColumns: (keyof HistoryRow)[] = [
  "answeredAt",
  "subject",
  "subjectName",
  "questionId",
  "topic",
  "correct",
  "firstAttempt",
  "hintUsed",
  "forgot",
  "dueReview",
  "excluded",
  "selectedOption",
  "difficulty",
  "xp",
  "learning",
  "activeMs",
  "practiceKind",
  "errorKind",
  "courseLesson",
];

function csvCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  const text = String(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** Excel でそのまま開けるよう BOM 付き UTF-8 CSV を返す。 */
export function historyToCsv(data: HistoryExport): string {
  const lines = [historyCsvColumns.join(",")];
  for (const row of data.answers)
    lines.push(historyCsvColumns.map((c) => csvCell(row[c])).join(","));
  return "﻿" + lines.join("\r\n") + "\r\n";
}
