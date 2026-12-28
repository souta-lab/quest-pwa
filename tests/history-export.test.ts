import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildHistoryExport,
  historyToCsv,
} from "../shared/history-export";

const names = { japanese: "国語", math: "数学" };
const answer = (extra: Record<string, unknown> = {}) => ({
  questionId: "q1",
  subject: "japanese",
  at: 1700000000000,
  correct: true,
  option: "a",
  hint: false,
  forgot: false,
  first: true,
  dueReview: false,
  xp: 10,
  learning: 1,
  difficulty: 2,
  ...extra,
});

test("export sorts answers chronologically and summarizes by subject", () => {
  const data = buildHistoryExport({
    answers: [
      answer({ at: 1700000100000, correct: false, subject: "math" }),
      answer({ at: 1700000000000 }),
    ],
    examRecords: [
      {
        id: "e1",
        date: "2026-12-01",
        label: "模試",
        timed: true,
        scores: [{ subject: "japanese", score: 80, maxScore: 100 }],
      },
    ],
    subjectNames: names,
    exportedAt: 1700000200000,
  });
  assert.equal(data.format, "quest-history-export");
  assert.equal(data.answers.length, 2);
  assert.equal(data.answers[0].subject, "japanese");
  assert.equal(data.answers[0].subjectName, "国語");
  assert.equal(data.summary.totalAnswers, 2);
  assert.equal(data.summary.correctAnswers, 1);
  assert.equal(data.summary.accuracy, 0.5);
  assert.equal(data.summary.bySubject.length, 2);
  assert.equal(
    data.summary.bySubject.find((x) => x.subject === "math")?.accuracy,
    0,
  );
  assert.equal(data.examRecords.length, 1);
  assert.equal(data.exportedAt, new Date(1700000200000).toISOString());
});

test("empty history exports with null accuracy and no rows", () => {
  const data = buildHistoryExport({
    answers: [],
    examRecords: [],
    subjectNames: names,
  });
  assert.equal(data.summary.totalAnswers, 0);
  assert.equal(data.summary.accuracy, null);
  assert.equal(data.summary.firstAnswerAt, null);
  const csv = historyToCsv(data);
  assert.ok(csv.startsWith("﻿answeredAt,"));
  assert.equal(csv.trim().split("\r\n").length, 1);
});

test("csv escapes commas, quotes and newlines and keeps booleans readable", () => {
  const data = buildHistoryExport({
    answers: [
      answer({ topic: '比例,"反比例"\n基礎', correct: false, option: null }),
    ],
    examRecords: [],
    subjectNames: names,
  });
  const csv = historyToCsv(data);
  assert.ok(csv.includes('"比例,""反比例""\n基礎"'));
  const line = csv.split("\r\n")[1];
  assert.ok(line.includes(",false,true,false,"));
  // null option becomes an empty cell
  assert.ok(line.includes(",,"));
});
