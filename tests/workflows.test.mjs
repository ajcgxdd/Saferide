import assert from "node:assert/strict";
import test from "node:test";

const origin = process.env.SAFERIDE_TEST_ORIGIN;
const password = process.env.SAFERIDE_TEST_PASSWORD;
if (!origin || new URL(origin).hostname !== "127.0.0.1" || !password) {
  throw new Error("Set SAFERIDE_TEST_ORIGIN and SAFERIDE_TEST_PASSWORD for a fresh local test deployment.");
}
const auth = "Basic " + Buffer.from(`demo:${password}`).toString("base64");

async function request(path, method = "GET", data) {
  return fetch(new URL("/api/" + path, origin), {
    method,
    headers: { authorization: auth, origin, "content-type": "application/json" },
    body: data === undefined ? undefined : JSON.stringify(data),
  });
}

async function json(path, method, data) {
  const res = await request(path, method, data);
  assert.equal(res.status, 200, path);
  return res.json();
}

test("private demo workflows on an empty PostgreSQL database", async (t) => {
  await t.test("private access and cross-origin write protection", async () => {
    assert.equal((await fetch(new URL("/api/contacts", origin))).status, 401);
    const crossOrigin = await fetch(new URL("/api/seed", origin), {
      method: "POST", headers: { authorization: auth, origin: "https://example.invalid" },
    });
    assert.equal(crossOrigin.status, 403);
  });

  const { counts } = await json("stats");
  for (const key of ["incidentsTotal", "ridesTotal", "sosTotal", "contactsTotal"]) {
    assert.equal(counts[key], 0, "Integration tests require an empty disposable database");
  }

  await t.test("concurrent initialization writes one complete dataset", async () => {
    const seeds = await Promise.all(Array.from({ length: 4 }, () => json("seed", "POST")));
    assert.equal(seeds.filter((r) => r.seeded).length, 1);
    const stats = await json("stats");
    assert.equal(stats.counts.incidentsTotal, 167);
    assert.equal(stats.counts.contactsTotal, 3);
    assert.equal(stats.counts.sosTotal, 5);
    assert.equal(stats.byHour.reduce((sum, bucket) => sum + bucket.count, 0), 167);
    assert.equal((await request("seed?force=1", "POST")).status, 403);
  });

  await t.test("concurrent adds respect the last available contact slot", async () => {
    const [contact] = await json("contacts");
    await json("contacts/" + contact.id, "DELETE");
    const attempts = await Promise.all([1, 2, 3].map(() =>
      request("contacts", "POST", { name: "Test", phone: "5550100" })));
    assert.deepEqual(attempts.map((r) => r.status).sort(), [200, 409, 409]);
    assert.equal((await json("contacts")).length, 3);
  });

  await t.test("concurrent SOS creation and guardian actions preserve state", async () => {
    await Promise.all([1, 2, 3].map(() => json("sos", "POST", { lat: 28.6, lng: 77.2 })));
    const active = await json("sos?active=1");
    assert.equal(active.length, 1);
    const path = "sos/" + active[0].id;
    const accepts = await Promise.all([1, 2].map(() => request(path, "PATCH", { status: "accepted" })));
    assert.deepEqual(accepts.map((r) => r.status).sort(), [200, 409]);
    await json(path, "PATCH", { status: "resolved" });
    assert.equal((await request(path, "PATCH", { status: "cancelled" })).status, 409);
    assert.equal((await json("sos?active=1")).length, 0);
  });

  await t.test("ride completion is repeatable and rejects late pings", async () => {
    const ride = await json("rides", "POST", { startLocation: "Station", endLocation: "Market" });
    const path = "rides/" + ride.id;
    await json(path, "PATCH", { lat: 28.6, lng: 77.2 });
    await json(path, "PATCH", { action: "end" });
    const ended = (await json("rides")).find((r) => r.id === ride.id).endedAt;
    await json(path, "PATCH", { action: "end" });
    assert.equal((await json("rides")).find((r) => r.id === ride.id).endedAt, ended);
    assert.equal((await request(path, "PATCH", { lat: 0, lng: 0 })).status, 409);
  });

  await t.test("reporting refreshes analytics and rejects invalid locations", async () => {
    const probability = "analytics/incident-probability?lat=28.6&lng=77.2&hour=19";
    const before = await json(probability);
    assert.equal((await request("analytics/incident-probability")).status, 400);
    assert.equal((await request("incidents", "POST", { category: "Theft", lat: null, lng: 0 })).status, 400);
    await json("incidents", "POST", { category: "Theft", lat: 28.6, lng: 77.2, anonymous: true });
    assert.ok((await json(probability)).trainedOn > before.trainedOn);
    const { zones } = await json("analytics/hazard-zones");
    assert.equal(zones.reduce((sum, zone) => sum + zone.incidentCount, 0), 168);
  });
});
