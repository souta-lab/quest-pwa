export type CourseSelection = {
  subject: string;
  topic: string;
  lesson: string;
};
export const COURSE_CONTENT_VERSION = "course-1";
export type RecallRecord = {
  readAt: number;
  attempts: number;
  firstCorrectAt: number;
  lastCorrectAt: number;
  delayedAt: number;
  lastAttemptAt: number;
  lastCorrect: boolean;
  lastRequestId?: string;
  lastSupportAt?: number;
};
export type CourseState = {
  active: CourseSelection | null;
  records: Record<string, RecallRecord>;
};
export const courseKey = (s: CourseSelection) =>
  `${s.subject}/${s.topic}/${s.lesson}`;
export const emptyCourse = (): CourseState => ({ active: null, records: {} });
export const courseSteps = ["教材", "記述で再現", "別問で使う", "翌日以降"];
export type ResponseMode = "recall" | "recognition";

export type CourseMapLesson = {
  title: string;
};

export type CourseProgressFilter = "all" | "not-started" | "in-progress" | "done";

export type CourseProgressStatus = Exclude<CourseProgressFilter, "all">;

export type CourseProgressLesson = CourseMapLesson & {
  done?: boolean;
  steps?: readonly boolean[];
};

export function courseLessonProgress(
  lesson: CourseProgressLesson,
): CourseProgressStatus {
  if (lesson.done) return "done";
  if (lesson.steps?.some(Boolean)) return "in-progress";
  return "not-started";
}

export type CourseMapUnit<L extends CourseMapLesson = CourseMapLesson> = {
  key: string;
  subject: string;
  topic: string;
  lessons: L[];
};

export type FilteredCourseMapUnit<
  U extends CourseMapUnit<L>,
  L extends CourseMapLesson = U["lessons"][number],
> = {
  unit: U;
  unitNumber: number;
  lessons: L[];
};

const normalizeCourseQuery = (text: string) =>
  text.normalize("NFKC").toLowerCase();

export function filterCourseMapUnits<
  U extends CourseMapUnit<L>,
  L extends CourseMapLesson = U["lessons"][number],
>(
  units: readonly U[],
  subject: string,
  query: string,
  progress: CourseProgressFilter = "all",
): FilteredCourseMapUnit<U, L>[] {
  const subjectUnits = units.filter((u) => u.subject === subject);
  const trimmed = normalizeCourseQuery(query).trim();
  if (!trimmed && progress === "all") {
    return subjectUnits.map((unit, index) => ({
      unit,
      unitNumber: index + 1,
      lessons: unit.lessons,
    }));
  }
  const tokens = trimmed ? trimmed.split(/\s+/) : [];
  const matchesProgress = (lesson: L) =>
    progress === "all" ||
    courseLessonProgress(lesson as CourseProgressLesson) === progress;
  const matched: FilteredCourseMapUnit<U, L>[] = [];
  for (let index = 0; index < subjectUnits.length; index++) {
    const unit = subjectUnits[index];
    const normalizedTopic = normalizeCourseQuery(unit.topic);
    if (tokens.every((t) => normalizedTopic.includes(t)) && progress === "all") {
      matched.push({
        unit,
        unitNumber: index + 1,
        lessons: unit.lessons,
      });
      continue;
    }
    const lessons = unit.lessons.filter((lesson) => {
      if (!matchesProgress(lesson)) return false;
      if (tokens.length === 0) return true;
      if (tokens.every((t) => normalizedTopic.includes(t))) return true;
      const combined = `${normalizedTopic} ${normalizeCourseQuery(lesson.title)}`;
      return tokens.every((t) => combined.includes(t));
    });
    if (lessons.length > 0) {
      matched.push({
        unit,
        unitNumber: index + 1,
        lessons,
      });
    }
  }
  return matched;
}
