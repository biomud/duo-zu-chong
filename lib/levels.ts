export type Level = "小虫" | "多足虫" | "岩壁爬行者" | "上海岩馆地头蛇";

const LEVEL_THRESHOLDS = [
  { min: 0, name: "小虫" },
  { min: 5, name: "多足虫" },
  { min: 15, name: "岩壁爬行者" },
  { min: 30, name: "上海岩馆地头蛇" },
] as const satisfies readonly { min: number; name: Level }[];

export function getLevel(count: number): Level {
  const safeCount = normalizeCount(count);

  if (safeCount >= 30) return "上海岩馆地头蛇";
  if (safeCount >= 15) return "岩壁爬行者";
  if (safeCount >= 5) return "多足虫";
  return "小虫";
}

export function getNextLevelThreshold(count: number): number | null {
  const safeCount = normalizeCount(count);
  const next = LEVEL_THRESHOLDS.find((level) => level.min > safeCount);
  return next?.min ?? null;
}

export function progressToNextLevel(
  count: number,
): { current: number; target: number; percent: number } | null {
  const safeCount = normalizeCount(count);
  const nextThreshold = getNextLevelThreshold(safeCount);

  if (nextThreshold === null) return null;

  return {
    current: safeCount,
    target: nextThreshold,
    percent: Math.min(100, Math.round((safeCount / nextThreshold) * 100)),
  };
}

function normalizeCount(count: number): number {
  return Math.max(0, Math.floor(count));
}
