import { test } from "node:test";
import assert from "node:assert/strict";
import {
  assertPlanSatisfied,
  buildGenerationInstruction,
  validateGenerationPlan,
  type GenerationPlan,
} from "../scripts/generate-plan";
import { questionSchema } from "../scripts/question-schema";

const listeningPlan: GenerationPlan = {
  subject: "english",
  topic: "聞き取り",
  kind: "listening",
  count: 3,
  difficulty: 1,
  evidence: "The train leaves at nine in the morning from platform 3.",
  source: "テスト用の根拠資料",
};
const plainPlan: GenerationPlan = {
  subject: "math1",
  topic: "二次関数",
  count: 3,
  difficulty: 2,
  evidence: "実数xについて(x-a)^2は0以上。",
  source: "テスト用の根拠資料",
};

test("listening plan instruction requires listening:{script,maxPlays}", () => {
  const instruction = buildGenerationInstruction(listeningPlan);
  assert.ok(instruction.includes("listening:{script,maxPlays}"));
  assert.ok(instruction.includes("必ず含める"));
  assert.ok(instruction.includes("maxPlaysは1〜5"));
  validateGenerationPlan(listeningPlan);
});

test("plain plan instruction does not require listening", () => {
  const instruction = buildGenerationInstruction(plainPlan);
  assert.ok(!instruction.includes("listening:{script,maxPlays}"));
  validateGenerationPlan(plainPlan);
});

test("non-english listening plan is rejected", () => {
  assert.throws(
    () => validateGenerationPlan({ ...listeningPlan, subject: "math1" }),
    /英語\(english\)でのみ/,
  );
  assert.throws(
    () => validateGenerationPlan({ ...plainPlan, kind: "bogus" as never }),
    /未知の生成種別/,
  );
});

test("listening plan rejects generated questions without listening", () => {
  assert.throws(() => assertPlanSatisfied(listeningPlan, {}), /listening/);
  assert.doesNotThrow(() =>
    assertPlanSatisfied(listeningPlan, {
      listening: { script: "Hello there, this is a test script.", maxPlays: 2 },
    }),
  );
  assert.doesNotThrow(() => assertPlanSatisfied(plainPlan, {}));
});

test("generated listening question passes questionSchema only for english", () => {
  const q = {
    id: "gen-en-listening",
    subject: "english",
    topic: "聞き取り",
    stem: "放送によると、電車は何時に出発しますか。",
    options: [
      { id: "0", text: "8時" },
      { id: "1", text: "9時" },
      { id: "2", text: "10時" },
      { id: "3", text: "11時" },
    ],
    correct: "1",
    explanation: "放送で nine in the morning と述べられている。",
    hints: ["時刻の表現に注意して聞こう。"],
    difficulty: 1,
    expectedSeconds: 60,
    family: "gen-en-listening",
    version: 1,
    source: "テスト用の問題データ",
    listening: {
      script: "The train leaves at nine in the morning.",
      maxPlays: 2,
    },
  };
  assert.equal(questionSchema.safeParse(q).success, true);
  assert.equal(
    questionSchema.safeParse({ ...q, id: "gen-math", subject: "math1" })
      .success,
    false,
  );
  const { listening: _dropped, ...withoutListening } = q;
  assert.equal(questionSchema.safeParse(withoutListening).success, true);
  assert.throws(() =>
    assertPlanSatisfied(
      listeningPlan,
      withoutListening as { listening?: unknown },
    ),
  );
});
