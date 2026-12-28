import { test } from "node:test";
import assert from "node:assert/strict";
import {
  courseLessonProgress,
  filterCourseMapUnits,
  type CourseProgressLesson,
} from "../shared/course";

type L = CourseProgressLesson & { key: string };
const lesson = (title: string, extra: Partial<L> = {}): L => ({
  key: title,
  title,
  ...extra,
});
const units = [
  {
    key: "u1",
    subject: "math",
    topic: "二次関数",
    lessons: [
      lesson("平方完成", {}),
      lesson("最大・最小", { steps: [true, false, false, false] }),
      lesson("判別式", { steps: [true, true, true, true], done: true }),
    ],
  },
  {
    key: "u2",
    subject: "math",
    topic: "三角比",
    lessons: [
      lesson("正弦定理", { steps: [true, true, true, true], done: true }),
    ],
  },
  {
    key: "u3",
    subject: "english",
    topic: "時制",
    lessons: [lesson("現在完了", {})],
  },
];

test("courseLessonProgress classifies done / in-progress / not-started", () => {
  assert.equal(courseLessonProgress({ title: "x", done: true }), "done");
  assert.equal(
    courseLessonProgress({ title: "x", steps: [true, false, false, false] }),
    "in-progress",
  );
  assert.equal(courseLessonProgress({ title: "x" }), "not-started");
  assert.equal(
    courseLessonProgress({ title: "x", steps: [false, false, false, false] }),
    "not-started",
  );
});

test("filterCourseMapUnits default (no 4th arg) matches the previous behaviour exactly", () => {
  assert.deepEqual(
    filterCourseMapUnits(units, "math", ""),
    filterCourseMapUnits(units, "math", "", "all"),
  );
  assert.equal(filterCourseMapUnits(units, "math", "二次").length, 1);
});

test("filterCourseMapUnits filters lessons by status and drops empty units", () => {
  const done = filterCourseMapUnits(units, "math", "", "done");
  assert.deepEqual(
    done.map((u) => u.unit.key),
    ["u1", "u2"],
  );
  assert.deepEqual(
    done[0].lessons.map((l) => l.title),
    ["判別式"],
  );
  assert.equal(done[0].unitNumber, 1);
  const fresh = filterCourseMapUnits(units, "math", "", "not-started");
  assert.deepEqual(
    fresh.map((u) => u.unit.key),
    ["u1"],
  );
  assert.deepEqual(
    fresh[0].lessons.map((l) => l.title),
    ["平方完成"],
  );
});

test("filterCourseMapUnits composes with the text query", () => {
  const r = filterCourseMapUnits(units, "math", "最大", "in-progress");
  assert.equal(r.length, 1);
  assert.deepEqual(
    r[0].lessons.map((l) => l.title),
    ["最大・最小"],
  );
  // topic matches the query, but no in-progress lesson title matches:
  // only lessons matching both conditions survive
  const r2 = filterCourseMapUnits(units, "math", "二次関数", "done");
  assert.equal(r2.length, 1);
  assert.deepEqual(
    r2[0].lessons.map((l) => l.title),
    ["判別式"],
  );
});
