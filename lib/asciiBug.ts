const MAX_VISIBLE_LEGS = 32;
const MAX_BODY_SEGMENTS = 16;

export function renderBug(legs: number): string {
  const visibleLegs = Math.min(MAX_VISIBLE_LEGS, Math.max(0, Math.floor(legs)));
  const bodySegments = Math.max(
    1,
    Math.min(MAX_BODY_SEGMENTS, Math.ceil(Math.max(visibleLegs, 1) / 2)),
  );

  if (visibleLegs === 0) {
    return [
      `  ${"_".repeat(bodySegments + 4)}`,
      ` (0,0)${"=".repeat(bodySegments)}o`,
    ].join("\n");
  }

  const leftLegs = Math.ceil(visibleLegs / 2);
  const rightLegs = Math.floor(visibleLegs / 2);

  return [
    `  ${"_".repeat(bodySegments + 4)}`,
    ` (0,0)${"=".repeat(bodySegments)}o`,
    `  ${"/".repeat(leftLegs)}${" ".repeat(bodySegments)}${"\\".repeat(rightLegs)}`,
  ].join("\n");
}
