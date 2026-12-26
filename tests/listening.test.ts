import { test } from "node:test";
import assert from "node:assert/strict";
import { bank } from "../worker/bank";
import { initialState, next } from "../worker/engine";
import { studyReport } from "../worker/study-plan";
import { questionSchema } from "../scripts/question-schema";

const t = Date.UTC(2026, 9, 5);
const listeningQuestion = bank.find((q) => q.id === "en04")!;

test("starter bank carries a listening question for the new unit", () => {
  assert.ok(listeningQuestion, "en04 must exist");
  assert.equal(listeningQuestion.subject, "english");
  assert.equal(listeningQuestion.topic, "聞き取り");
  assert.equal(listeningQuestion.listening?.maxPlays, 2);
  assert.ok((listeningQuestion.listening?.script.length ?? 0) >= 10);
});

test("listening is a curriculum unit for english", () => {
  const s = initialState(bank);
  s.subjects = ["english"];
  const report = studyReport(s, bank, t);
  assert.ok(
    report.units.some(
      (u) => u.subject === "english" && u.topic === "聞き取り",
    ),
  );
});

test("public instance exposes the listening stimulus but not the answer", () => {
  const s = initialState(bank);
  s.subjects = ["english"];
  let found = null;
  for (let i = 0; i < 200 && !found; i++) {
    s.instance = null;
    const instance = next(s, t)!;
    if (instance.questionId === "en04") found = instance;
  }
  assert.ok(found, "en04 should be served within 200 draws");
  assert.equal(found.question.listening?.maxPlays, 2);
  assert.ok(found.question.listening?.script.includes("five o'clock"));
  assert.ok(!("correct" in found.question));
  assert.ok(!("explanation" in found.question));
});

test("question schema accepts listening for english and rejects it elsewhere", () => {
  const base = {
    id: "schema-en-listening",
    subject: "english",
    topic: "聞き取り",
    stem: "Listen and choose the best answer.",
    options: [
      { id: "0", text: "One." },
      { id: "1", text: "Two." },
      { id: "2", text: "Three." },
      { id: "3", text: "Four." },
    ],
    correct: "0",
    explanation: "放送の内容と一致する選択肢を選ぶ。",
    hints: ["数字や固有名詞に注意して聞こう。"],
    difficulty: 1,
    expectedSeconds: 60,
    family: "schema-en-listening",
    version: 1,
    source: "テスト用の問題データ",
    listening: {
      script: "The train leaves at nine in the morning.",
      maxPlays: 2,
    },
  };
  assert.equal(questionSchema.safeParse(base).success, true);
  assert.equal(
    questionSchema.safeParse({ ...base, id: "schema-math", subject: "math1" })
      .success,
    false,
  );
});
