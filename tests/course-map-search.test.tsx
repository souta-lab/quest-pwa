import { test } from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { filterCourseMapUnits } from "../shared/course";
import { CourseMap } from "../src/CoursePage";
import { initialState, overview } from "../worker/engine";

function sampleCourseOverview() {
  const s = initialState();
  s.subjects = ["math1", "physics"];
  return overview(s, Date.UTC(2026, 9, 19));
}

test("filterCourseMapUnits returns all subject units and lessons unchanged when query is empty or whitespace", () => {
  const o = sampleCourseOverview();
  const mathUnits = o.course.units.filter((u) => u.subject === "math1");
  assert.ok(mathUnits.length >= 2);

  for (const empty of ["", "   ", "\u3000\t "]) {
    const result = filterCourseMapUnits(o.course.units, "math1", empty);
    assert.equal(result.length, mathUnits.length);
    result.forEach((item, index) => {
      assert.equal(item.unit.key, mathUnits[index].key);
      assert.equal(item.unitNumber, index + 1);
      assert.deepEqual(item.lessons, mathUnits[index].lessons);
    });
  }
});

test("filterCourseMapUnits matches unit topic (showing all lessons in unit) and individual lesson titles", () => {
  const o = sampleCourseOverview();
  const mathUnits = o.course.units.filter((u) => u.subject === "math1");
  const firstUnit = mathUnits[0];
  assert.ok(firstUnit.lessons.length >= 2);

  // Unit topic match returns all lessons in that unit
  const byTopic = filterCourseMapUnits(
    o.course.units,
    "math1",
    firstUnit.topic,
  );
  assert.ok(byTopic.some((item) => item.unit.key === firstUnit.key));
  const matchedTopic = byTopic.find((item) => item.unit.key === firstUnit.key)!;
  assert.equal(matchedTopic.unitNumber, 1);
  assert.equal(matchedTopic.lessons.length, firstUnit.lessons.length);

  // Specific lesson title match narrows lessons within the unit
  const targetLesson = firstUnit.lessons[0];
  const byLesson = filterCourseMapUnits(
    o.course.units,
    "math1",
    targetLesson.title,
  );
  assert.equal(byLesson.length, 1);
  assert.equal(byLesson[0].unit.key, firstUnit.key);
  assert.deepEqual(
    byLesson[0].lessons.map((l) => l.key),
    [targetLesson.key],
  );
});

test("filterCourseMapUnits supports multi-token, NFKC/case-insensitive, subject scoping, and no-match queries", () => {
  const units = [
    {
      key: "bio/遺伝情報",
      subject: "bio",
      topic: "遺伝情報の発現",
      lessons: [{ title: "DNAの複製と転写" }, { title: "翻訳とコドン" }],
    },
    {
      key: "math1/2次関数",
      subject: "math1",
      topic: "2次関数",
      lessons: [{ title: "平方完成と頂点" }, { title: "最大値と最小値" }],
    },
  ];

  // Case-insensitive and full-width NFKC normalization
  const dna = filterCourseMapUnits(units, "bio", "ｄｎａ");
  assert.equal(dna.length, 1);
  assert.deepEqual(
    dna[0].lessons.map((l) => l.title),
    ["DNAの複製と転写"],
  );

  // Multi-token across unit topic + lesson title (with full-width space)
  const combined = filterCourseMapUnits(units, "math1", "２次関数\u3000頂点");
  assert.equal(combined.length, 1);
  assert.deepEqual(
    combined[0].lessons.map((l) => l.title),
    ["平方完成と頂点"],
  );

  // Subject isolation: math1 unit does not leak into bio search
  assert.equal(filterCourseMapUnits(units, "bio", "2次関数").length, 0);

  // No match
  assert.equal(
    filterCourseMapUnits(units, "math1", "存在しない単元名xyz").length,
    0,
  );
});

test("CourseMap renders unchanged full list on empty query and filters DOM on non-empty query", () => {
  const o = sampleCourseOverview();
  const mathUnits = o.course.units.filter((u) => u.subject === "math1");
  const currentKey = mathUnits[0].lessons[0].key;

  const emptyHtml = renderToStaticMarkup(
    <CourseMap
      subjects={o.subjects}
      subject="math1"
      onSubjectChange={() => {}}
      units={o.course.units}
      currentKey={currentKey}
      query=""
      onQueryChange={() => {}}
      onChoose={() => {}}
    />,
  );
  assert.match(emptyHtml, /上から基礎をつなぐ/);
  assert.match(emptyHtml, /class="course-unit-list"/);
  assert.equal(emptyHtml.includes("course-map-empty"), false);
  assert.equal(emptyHtml.includes("course-map-search-clear"), false);
  for (const u of mathUnits) {
    assert.ok(emptyHtml.includes(`<h2>${u.topic}</h2>`), u.topic);
    for (const l of u.lessons) {
      assert.ok(emptyHtml.includes(`<strong>${l.title}</strong>`), l.title);
    }
  }

  const targetLesson = mathUnits[0].lessons[0];
  const filteredHtml = renderToStaticMarkup(
    <CourseMap
      subjects={o.subjects}
      subject="math1"
      onSubjectChange={() => {}}
      units={o.course.units}
      currentKey={currentKey}
      query={targetLesson.title}
      onQueryChange={() => {}}
      onChoose={() => {}}
    />,
  );
  assert.match(filteredHtml, /1単元 · 1論点が一致/);
  assert.match(filteredHtml, /course-map-search-clear/);
  assert.ok(filteredHtml.includes(`<strong>${targetLesson.title}</strong>`));
  assert.equal(filteredHtml.includes(`<h2>${mathUnits[1].topic}</h2>`), false);

  const noMatchHtml = renderToStaticMarkup(
    <CourseMap
      subjects={o.subjects}
      subject="math1"
      onSubjectChange={() => {}}
      units={o.course.units}
      currentKey={currentKey}
      query="該当なしクエリ999"
      onQueryChange={() => {}}
      onChoose={() => {}}
    />,
  );
  assert.match(noMatchHtml, /0単元 · 0論点が一致/);
  assert.match(noMatchHtml, /course-map-empty/);
  assert.match(noMatchHtml, /該当なしクエリ999/);
  assert.equal(noMatchHtml.includes('class="course-unit-list"'), false);
});
