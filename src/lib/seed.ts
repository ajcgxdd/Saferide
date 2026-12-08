import { db } from "@/db";
import {
  commuters,
  guardians,
  trustedContacts,
  rides,
  sosRequests,
  incidentReports,
} from "@/db/schema";
import { eq, sql } from "drizzle-orm";
import {
  CLUSTER_ANCHORS,
  HOTSPOTS,
  INCIDENT_CATEGORIES,
  DEMO,
  nearestArea,
} from "./constants";
import { mulberry32 } from "./geo";

/* ---------------------------------------------------------------------------
 * Synthetic data generator — mirrors `generate_dummy_data` in the Django
 * project. Idempotent: no-ops when the dataset already exists.
 * ------------------------------------------------------------------------- */

const DESCRIPTIONS: Record<string, string[]> = {
  Harassment: [
    "Verbal harassment by group near bus stop",
    "Man followed and shouted comments",
    "Uncomfortable advances inside shared cab",
    "Harassed by street vendor, bystanders ignored",
  ],
  Catcalling: [
    "Catcalling from parked car",
    "Whistling and comments near metro exit",
    "Group catcalling outside market",
  ],
  Theft: [
    "Phone snatched by two-wheeler rider",
    "Bag picked in crowded lane",
    "Chain snatching attempt reported",
  ],
  Stalking: [
    "Same scooter followed for ~2 km",
    "Man trailing from metro station",
    "Repeated following near residence lane",
  ],
  "Suspicious Activity": [
    "Unattended vehicle circling block",
    "Person photographing commuters",
    "Group loitering in poorly lit alley",
  ],
  Assault: [
    "Physical altercation reported",
    "Attempted assault foiled by passersby",
    "Grabbed from behind, escaped and alerted patrol",
  ],
};

/** Hour distribution weighted heavily toward evening / late night. */
const HOUR_POOL = [
  8, 9, 10, 11, 12, 13, 14, 15, 16,
  17, 17, 18, 18, 19, 19, 19, 20, 20, 20,
  21, 21, 21, 22, 22, 22, 23, 23, 23,
  0, 0, 0, 1, 1, 2, 2, 3,
];

const VEHICLES: [string, string][] = [
  ["Cab", "DL 1RT 4821"],
  ["Cab", "DL 8CA 9034"],
  ["Auto", "DL 3RH 2210"],
  ["Cab", "DL 5TQ 7763"],
  ["Metro", "—"],
  ["Auto", "DL 9AB 1187"],
];

export interface SeedResult {
  seeded: boolean;
  incidents: number;
  message: string;
}

export async function seedIfEmpty(): Promise<SeedResult> {
  return db.transaction(async (tx) => {
    // Serialize the existence check and all seed writes across server instances.
    await tx.execute(sql`select pg_advisory_xact_lock(178534261)`);
    return populateDemo(tx);
  });
}

type SeedTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

async function populateDemo(tx: SeedTransaction): Promise<SeedResult> {
  /* Identities */
  const [commuter] = await tx
    .insert(commuters)
    .values({
      name: "Aanya Sharma",
      email: DEMO.commuterEmail,
      phone: "+91 98110 22334",
    })
    .onConflictDoNothing()
    .returning();
  const [guardian] = await tx
    .insert(guardians)
    .values({
      name: "Capt. Meera Nair",
      unit: "Night Patrol · District 4",
      email: DEMO.guardianEmail,
    })
    .onConflictDoNothing()
    .returning();
  // A previously committed demo identity also identifies a seeded database
  // after incident history has been pruned. Never append another fixture set.
  const [{ c }] = await tx.select({ c: sql<number>`count(*)::int` }).from(incidentReports);
  if (!commuter || c > 20) {
    return { seeded: false, incidents: c, message: "Dataset already exists" };
  }

  const guardianRow = guardian ?? (await tx
    .select()
    .from(guardians)
    .where(eq(guardians.email, DEMO.guardianEmail))
    .limit(1))[0];

  const rand = mulberry32(2024);

  /* Trusted contacts */
  await tx
    .insert(trustedContacts)
    .values([
      { commuterId: commuter.id, name: "Priya Sharma", relation: "Mother", phone: "+91 98100 11223" },
      { commuterId: commuter.id, name: "Sneha Kapoor", relation: "Roommate", phone: "+91 99715 66798" },
      { commuterId: commuter.id, name: "Rahul Verma", relation: "Friend", phone: "+91 98993 45120" },
    ])
    .onConflictDoNothing();

  /* Incident clusters — gaussian-ish jitter around the five anchors */
  const clusterSizes = [38, 30, 26, 22, 18];
  const incidentValues: (typeof incidentReports.$inferInsert)[] = [];
  const daysAgo = () => Math.floor(rand() * 60);

  for (let a = 0; a < CLUSTER_ANCHORS.length; a++) {
    const anchor = CLUSTER_ANCHORS[a];
    for (let i = 0; i < clusterSizes[a]; i++) {
      const lat = anchor.lat + (rand() - 0.5) * 0.014;
      const lng = anchor.lng + (rand() - 0.5) * 0.014;
      const category =
        INCIDENT_CATEGORIES[Math.floor(rand() * INCIDENT_CATEGORIES.length)];
      const when = new Date(
        Date.now() - daysAgo() * 864e5 -
          HOUR_POOL[Math.floor(rand() * HOUR_POOL.length)] * 36e5 -
          rand() * 36e5,
      );
      const descs = DESCRIPTIONS[category];
      incidentValues.push({
        commuterId: rand() < 0.6 ? commuter.id : null,
        category,
        description: descs[Math.floor(rand() * descs.length)],
        area: nearestArea(lat, lng),
        lat,
        lng,
        occurredAt: when,
      });
    }
  }
  /* Diffuse background noise */
  for (let i = 0; i < 24; i++) {
    const lat = 28.51 + rand() * 0.16;
    const lng = 77.165 + rand() * 0.1;
    const category =
      INCIDENT_CATEGORIES[Math.floor(rand() * INCIDENT_CATEGORIES.length)];
    const when = new Date(Date.now() - daysAgo() * 864e5 - rand() * 864e5);
    const descs = DESCRIPTIONS[category];
    incidentValues.push({
      category,
      description: descs[Math.floor(rand() * descs.length)],
      area: nearestArea(lat, lng),
      lat,
      lng,
      occurredAt: when,
    });
  }
  /* A few very recent (within 24h) so "today" stats light up */
  for (let i = 0; i < 9; i++) {
    const anchor = CLUSTER_ANCHORS[i % CLUSTER_ANCHORS.length];
    const lat = anchor.lat + (rand() - 0.5) * 0.012;
    const lng = anchor.lng + (rand() - 0.5) * 0.012;
    const category =
      INCIDENT_CATEGORIES[Math.floor(rand() * INCIDENT_CATEGORIES.length)];
    const descs = DESCRIPTIONS[category];
    incidentValues.push({
      category,
      description: descs[Math.floor(rand() * descs.length)],
      area: nearestArea(lat, lng),
      lat,
      lng,
      occurredAt: new Date(Date.now() - rand() * 20 * 36e5),
    });
  }
  await tx.insert(incidentReports).values(incidentValues);

  /* Completed rides (past 3 weeks) */
  const rideValues: (typeof rides.$inferInsert)[] = [];
  for (let i = 0; i < 10; i++) {
    const from = HOTSPOTS[Math.floor(rand() * HOTSPOTS.length)];
    let to = HOTSPOTS[Math.floor(rand() * HOTSPOTS.length)];
    if (to.name === from.name) to = HOTSPOTS[(HOTSPOTS.indexOf(from) + 3) % HOTSPOTS.length];
    const [vehicleType, vehicleNumber] = VEHICLES[i % VEHICLES.length];
    const started = new Date(Date.now() - Math.floor(rand() * 21) * 864e5 - rand() * 6 * 36e5);
    const ended = new Date(started.getTime() + (15 + rand() * 35) * 60e3);
    rideValues.push({
      commuterId: commuter.id,
      startLocation: from.name,
      endLocation: to.name,
      vehicleType,
      vehicleNumber,
      status: "completed",
      startLat: from.lat,
      startLng: from.lng,
      endLat: to.lat,
      endLng: to.lng,
      startedAt: started,
      endedAt: ended,
    });
  }
  await tx.insert(rides).values(rideValues);

  /* Historical SOS alerts */
  const sosHistory: (typeof sosRequests.$inferInsert)[] = [];
  for (let i = 0; i < 4; i++) {
    const anchor = CLUSTER_ANCHORS[Math.floor(rand() * CLUSTER_ANCHORS.length)];
    const created = new Date(Date.now() - (3 + Math.floor(rand() * 18)) * 864e5);
    const updated = new Date(created.getTime() + (3 + rand() * 9) * 60e3);
    sosHistory.push({
      commuterId: commuter.id,
      guardianId: guardianRow.id,
      lat: anchor.lat + (rand() - 0.5) * 0.008,
      lng: anchor.lng + (rand() - 0.5) * 0.008,
      area: anchor.name,
      status: "resolved",
      createdAt: created,
      updatedAt: updated,
    });
  }
  await tx.insert(sosRequests).values(sosHistory);

  /* One live pending SOS so the guardian console has something actionable */
  await tx.insert(sosRequests).values({
    commuterId: commuter.id,
    lat: CLUSTER_ANCHORS[4].lat + 0.002,
    lng: CLUSTER_ANCHORS[4].lng - 0.002,
    area: CLUSTER_ANCHORS[4].name,
    status: "pending",
  });

  return {
    seeded: true,
    incidents: incidentValues.length,
    message: `Seeded ${incidentValues.length} incidents, 10 rides, 5 SOS alerts`,
  };
}
