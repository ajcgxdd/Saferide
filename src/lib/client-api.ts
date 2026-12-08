"use client";

import type {
  ContactDTO,
  HazardZone,
  IncidentDTO,
  ProbabilityDTO,
  RideDTO,
  SosAlertDTO,
  StatsDTO,
} from "./types";

/** Typed client-side API wrappers (called only from "use client" UI). */

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error ?? `Request failed (${res.status})`);
  }
  return (await res.json()) as T;
}

/** Ensure the local demonstration dataset exists before a console loads. */
export const seedDemoData = () =>
  api<{ seeded: boolean; incidents: number; message: string }>("/api/seed", {
    method: "POST",
  });

/* ---------------------------------- Reads --------------------------------- */

export const fetchIncidents = (limit = 80) =>
  api<IncidentDTO[]>(`/api/incidents?limit=${limit}`);

export const fetchZones = () =>
  api<{ zones: HazardZone[] }>("/api/analytics/hazard-zones").then((r) => r.zones);

export const fetchProbability = (lat: number, lng: number, hour: number) =>
  api<ProbabilityDTO>(
    `/api/analytics/incident-probability?lat=${lat}&lng=${lng}&hour=${hour}`,
  );

export const fetchRides = () => api<RideDTO[]>("/api/rides");

export const fetchSos = (activeOnly = false) =>
  api<SosAlertDTO[]>(`/api/sos${activeOnly ? "?active=1" : ""}`);

export const fetchContacts = () => api<ContactDTO[]>("/api/contacts");

export const fetchStats = () => api<StatsDTO>("/api/stats");

/* -------------------------------- Mutations ------------------------------- */

export const triggerSos = (lat: number, lng: number) =>
  api<SosAlertDTO>("/api/sos", {
    method: "POST",
    body: JSON.stringify({ lat, lng }),
  });

export const patchSos = (id: string, status: string) =>
  api<{ id: string; status: string }>(`/api/sos/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });

export const reportIncident = (payload: {
  category: string;
  description: string;
  lat: number;
  lng: number;
  anonymous?: boolean;
}) =>
  api<{ id: string }>("/api/incidents", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const startRide = (payload: {
  startLocation: string;
  endLocation: string;
  vehicleType: string;
  vehicleNumber: string;
  startLat: number;
  startLng: number;
  endLat: number;
  endLng: number;
}) => api<{ id: string }>("/api/rides", { method: "POST", body: JSON.stringify(payload) });

export const endRide = (id: string) =>
  api(`/api/rides/${id}`, { method: "PATCH", body: JSON.stringify({ action: "end" }) });

export const pingRideLocation = (id: string, lat: number, lng: number) =>
  api(`/api/rides/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ lat, lng }),
  });

export const addContact = (payload: {
  name: string;
  relation: string;
  phone: string;
}) => api("/api/contacts", { method: "POST", body: JSON.stringify(payload) });

export const removeContact = (id: string) =>
  api(`/api/contacts/${id}`, { method: "DELETE" });
