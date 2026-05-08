import { db } from "@/lib/db";

export type FeedbackType = "changing" | "completed";

export const FEEDBACK_WINDOW_MS = 72 * 60 * 60 * 1000;

type FeedbackRecord = {
  deviceId: string;
  type: string;
  createdAt: number;
};

function formatLocalDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function distinctDeviceCount(feedbacks: FeedbackRecord[], type: FeedbackType) {
  return new Set(
    feedbacks
      .filter((feedback) => feedback.type === type)
      .map((feedback) => feedback.deviceId),
  ).size;
}

function latestCreatedAt(feedbacks: FeedbackRecord[], type: FeedbackType) {
  return feedbacks.reduce((latest, feedback) => {
    if (feedback.type !== type) return latest;
    return Math.max(latest, feedback.createdAt);
  }, 0);
}

export async function checkAndApplyAggregation(gymId: string): Promise<void> {
  const cutoff = Date.now() - FEEDBACK_WINDOW_MS;
  const result = await db.queryOnce({
    feedbacks: {
      $: {
        where: {
          gymId,
          createdAt: { $gte: cutoff },
        },
      },
    },
  });

  const feedbacks = (result.data.feedbacks ?? []) as FeedbackRecord[];
  const changingCount = distinctDeviceCount(feedbacks, "changing");
  const completedCount = distinctDeviceCount(feedbacks, "completed");
  const latestChanging = latestCreatedAt(feedbacks, "changing");
  const latestCompleted = latestCreatedAt(feedbacks, "completed");

  if (
    completedCount >= 2 &&
    (latestCompleted > latestChanging || changingCount < 2)
  ) {
    await db.transact(
      db.tx.gyms[gymId].update({
        lastResetDate: formatLocalDate(new Date()),
        resetStatus: "normal",
      }),
    );
    return;
  }

  if (
    changingCount >= 2 &&
    (latestChanging > latestCompleted || completedCount < 2)
  ) {
    await db.transact(
      db.tx.gyms[gymId].update({
        resetStatus: "changing",
      }),
    );
  }
}
