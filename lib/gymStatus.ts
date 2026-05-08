export type GymStatus = "fresh" | "half" | "risk";

export function daysSinceReset(lastResetDate: string): number {
  const reset = new Date(lastResetDate);
  if (Number.isNaN(reset.getTime())) return 0;
  const now = new Date();
  const ms = now.getTime() - reset.getTime();
  return Math.max(0, Math.floor(ms / (1000 * 60 * 60 * 24)));
}

export function getGymStatus(gym: {
  lastResetDate: string;
  resetStatus: string;
}): GymStatus {
  if (gym.resetStatus === "changing") return "risk";
  const days = daysSinceReset(gym.lastResetDate);
  if (days <= 13) return "fresh";
  if (days <= 24) return "half";
  return "risk";
}

export function getStatusLabel(status: GymStatus): string {
  switch (status) {
    case "fresh":
      return "新鲜期";
    case "half":
      return "半衰期";
    case "risk":
      return "高危期";
  }
}

export function getStatusColor(status: GymStatus): string {
  switch (status) {
    case "fresh":
      return "#22c55e";
    case "half":
      return "#eab308";
    case "risk":
      return "#ef4444";
  }
}

export function getStatusBlurb(status: GymStatus): string {
  return getStatusDescription(status);
}

export function getStatusDescription(status: GymStatus): string {
  switch (status) {
    case "fresh":
      return "刚换线不久，线路新鲜，值得来磕";
    case "half":
      return "线路状态适中，热门线可能已被磕开";
    case "risk":
      return "已经过去很久，换线概率高，建议查看公众号";
  }
}

export function formatDuration(days: number): string {
  const safeDays = Math.max(0, Math.floor(days));
  if (safeDays < 7) return `约 ${safeDays} 天`;
  if (safeDays < 60) return `约 ${Math.round(safeDays / 7)} 周`;
  return `约 ${Math.round(safeDays / 30)} 个月`;
}
