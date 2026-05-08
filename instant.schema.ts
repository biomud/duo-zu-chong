// Docs: https://www.instantdb.com/docs/modeling-data

import { i } from "@instantdb/react-native";

const _schema = i.schema({
  entities: {
    gyms: i.entity({
      name: i.string().indexed(),
      district: i.string(),
      address: i.string(),
      phone: i.string().optional(),
      officialLink: i.string(),
      latitude: i.number(),
      longitude: i.number(),
      lastResetDate: i.string(),
      resetStatus: i.string(),
    }),
    feedbacks: i.entity({
      gymId: i.string().indexed(),
      deviceId: i.string().indexed(),
      type: i.string(),
      createdAt: i.number().indexed(),
    }),
    checkins: i.entity({
      gymId: i.string().indexed(),
      deviceId: i.string().indexed(),
      createdAt: i.number().indexed(),
      gpsVerified: i.boolean(),
      distanceMeters: i.number(),
      feel: i.string(),
    }),
  },
  rooms: {},
  links: {
    gymFeedbacks: {
      forward: {
        on: "gyms",
        has: "many",
        label: "feedbacks",
      },
      reverse: {
        on: "feedbacks",
        has: "one",
        label: "gym",
        onDelete: "cascade",
      },
    },
    gymCheckins: {
      forward: {
        on: "gyms",
        has: "many",
        label: "checkins",
      },
      reverse: {
        on: "checkins",
        has: "one",
        label: "gym",
        onDelete: "cascade",
      },
    },
  },
});

// This helps TypeScript display nicer intellisense
type _AppSchema = typeof _schema;
interface AppSchema extends _AppSchema {}
const schema: AppSchema = _schema;

export type { AppSchema };
export default schema;
