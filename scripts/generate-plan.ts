export interface GenerationPlan {
  subject: string;
  topic: string;
  count: number;
  difficulty: number;
  evidence: string;
  source: string;
  /** "listening" のとき生成物へ listening:{script,maxPlays} を必須とする。英語のみ。 */
  kind?: "listening";
}

export function validateGenerationPlan(plan: GenerationPlan): void {
  if (
    !Number.isInteger(plan.count) ||
    plan.count < 1 ||
    plan.count > 500 ||
    !plan.evidence ||
    !plan.source
  )
    throw Error("1〜500問の小バッチと、根拠資料本文・出典を指定してください。");
  if (plan.kind !== undefined && plan.kind !== "listening")
    throw Error(`未知の生成種別です: ${String(plan.kind)}`);
  if (plan.kind === "listening" && plan.subject !== "english")
    throw Error("リスニング問題は英語(english)でのみ生成できます。");
}

export function buildGenerationInstruction(plan: GenerationPlan): string {
  const base = `共通テスト向けのオリジナル4択短問を生成。正解は1つ、順序依存選択肢不可、想定3分以内。根拠資料の範囲のみで作問。不足するなら作問せずエラーを返す。科目:${plan.subject} 単元:${plan.topic} 難度:${plan.difficulty}。JSONのみ返す。形式:{id,subject,topic,stem,options:[{id,text}×4],correct,explanation,hints:[着眼点],difficulty:1〜3,expectedSeconds:15〜180,family,version:1,source}。数式は$...$で囲む。source:${plan.source}。根拠資料:\n${plan.evidence}`;
  if (plan.kind !== "listening") return base;
  return (
    base +
    `\nこれはリスニング問題である。出力JSONに listening:{script,maxPlays} を必ず含めること(listening無しの出力は無効)。scriptは根拠資料の範囲内で作る自然な英語の聞き取り素材(会話文またはアナウンス等)、stemはその内容を問う日本語の設問、optionsは内容理解を問う4択、maxPlaysは1〜5の整数(原則2)。`
  );
}

/** 生成後の検証: listening plan なのに listening が無い生成物は棄却する。 */
export function assertPlanSatisfied(
  plan: GenerationPlan,
  question: { listening?: unknown },
): void {
  if (plan.kind === "listening" && !question.listening)
    throw Error(
      "listening plan requires a listening field in the generated question",
    );
}
