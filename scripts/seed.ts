/// <reference types="node" />

import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

import { i, init } from "@instantdb/admin";

const seedSchema = i.schema({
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
  },
  rooms: {},
  links: {},
});

type GymSeed = {
  id: string;
  name: string;
  daysSinceReset: number;
  phone: string;
  officialLink: string;
};

type GymRecord = {
  id: string;
  name: string;
  district: string;
  address: string;
  phone?: string;
  officialLink: string;
  latitude: number;
  longitude: number;
  lastResetDate: string;
  resetStatus: string;
};

const seedGyms: GymSeed[] = [
  {
    id: "11111111-1111-4111-8111-111111111111",
    name: "默林岩馆",
    daysSinceReset: 5,
    phone: "021-0000-0001",
    officialLink: "https://example.com/merlin-climbing",
  },
  {
    id: "22222222-2222-4222-8222-222222222222",
    name: "岩舍上海",
    daysSinceReset: 18,
    phone: "021-0000-0002",
    officialLink: "https://example.com/rock-house-shanghai",
  },
  {
    id: "33333333-3333-4333-8333-333333333333",
    name: "OnTheRocks 攀岩",
    daysSinceReset: 35,
    phone: "021-0000-0003",
    officialLink: "https://example.com/on-the-rocks",
  },
  {
    id: "44444444-4444-4444-8444-444444444444",
    name: "VTR 攀岩",
    daysSinceReset: 10,
    phone: "021-0000-0004",
    officialLink: "https://example.com/vtr-climbing",
  },
  {
    id: "55555555-5555-4555-8555-555555555555",
    name: "Helo 岩馆",
    daysSinceReset: 28,
    phone: "021-0000-0005",
    officialLink: "https://example.com/helo-climbing",
  },
];

const districts = ["徐汇", "浦东", "静安", "长宁", "闵行"];

function loadEnv() {
  const envPath = resolve(process.cwd(), ".env");
  if (!existsSync(envPath)) {
    throw new Error("Missing .env file.");
  }

  for (const rawLine of readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) {
      continue;
    }

    const separatorIndex = line.indexOf("=");
    if (separatorIndex === -1) {
      continue;
    }

    const key = line.slice(0, separatorIndex).trim();
    const rawValue = line.slice(separatorIndex + 1).trim();
    const value = rawValue.replace(/^['"]|['"]$/g, "");

    process.env[key] ||= value;
  }
}

function daysAgoIsoDate(days: number) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toISOString().slice(0, 10);
}

function seededNumber(seed: string, salt: number) {
  let hash = salt;
  for (let index = 0; index < seed.length; index += 1) {
    hash = (hash * 31 + seed.charCodeAt(index)) >>> 0;
  }
  return hash / 0xffffffff;
}

function buildGymRecord(seed: GymSeed): Omit<GymRecord, "id"> {
  const district = districts[Math.floor(seededNumber(seed.name, 17) * districts.length)];
  const latitude = Number((31.0 + seededNumber(seed.name, 31) * 0.4).toFixed(6));
  const longitude = Number((121.3 + seededNumber(seed.name, 47) * 0.4).toFixed(6));

  return {
    name: seed.name,
    district,
    address: `上海市${district}区占位路 ${100 + seed.daysSinceReset} 号`,
    phone: seed.phone,
    officialLink: seed.officialLink,
    latitude,
    longitude,
    lastResetDate: daysAgoIsoDate(seed.daysSinceReset),
    resetStatus: "normal",
  };
}

function getStatusBucket(daysSinceReset: number) {
  if (daysSinceReset <= 13) {
    return "fresh";
  }

  if (daysSinceReset <= 24) {
    return "half";
  }

  return "risk";
}

function recordsMatch(existing: GymRecord, next: Omit<GymRecord, "id">) {
  return Object.entries(next).every(([key, value]) => existing[key as keyof GymRecord] === value);
}

async function main() {
  loadEnv();

  const appId = process.env.EXPO_PUBLIC_INSTANT_APP_ID;
  const adminToken = process.env.INSTANT_APP_ADMIN_TOKEN;

  if (!appId || !adminToken) {
    throw new Error("Missing EXPO_PUBLIC_INSTANT_APP_ID or INSTANT_APP_ADMIN_TOKEN in .env.");
  }

  const db = init({ appId, adminToken, schema: seedSchema });
  const seedNames = seedGyms.map((gym) => gym.name);
  const existingResult = await db.query({
    gyms: {
      $: {
        where: {
          name: { $in: seedNames },
        },
      },
    },
  });

  const existingByName = new Map(
    ((existingResult.gyms ?? []) as GymRecord[]).map((gym) => [gym.name, gym]),
  );

  const chunks = [];
  let created = 0;
  let updated = 0;
  let skipped = 0;

  for (const seed of seedGyms) {
    const nextGym = buildGymRecord(seed);
    const existing = existingByName.get(seed.name);

    if (existing && recordsMatch(existing, nextGym)) {
      skipped += 1;
      continue;
    }

    chunks.push(db.tx.gyms[existing?.id ?? seed.id].update(nextGym));
    if (existing) {
      updated += 1;
    } else {
      created += 1;
    }
  }

  if (chunks.length > 0) {
    await db.transact(chunks);
  }

  const statusCounts = seedGyms.reduce(
    (counts, gym) => {
      counts[getStatusBucket(gym.daysSinceReset)] += 1;
      return counts;
    },
    { fresh: 0, half: 0, risk: 0 },
  );

  console.log(
    [
      `Seed complete: ${seedGyms.length} gyms`,
      `${created} created`,
      `${updated} updated`,
      `${skipped} already existed, skipped`,
      `${statusCounts.fresh} fresh`,
      `${statusCounts.half} half`,
      `${statusCounts.risk} risk`,
    ].join(", "),
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
