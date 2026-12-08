/** Shared API payload types (safe to import from client components). */

export type RiskLevel = "High" | "Medium" | "Low";
export type SosStatus =
  | "pending"
  | "accepted"
  | "declined"
  | "resolved"
  | "cancelled";

export interface HazardZone {
  id: string;
  label: string;
  lat: number;
  lng: number;
  radiusKm: number;
  incidentCount: number;
  riskLevel: RiskLevel;
  topCategory: string;
}

export interface IncidentDTO {
  id: string;
  category: string;
  description: string;
  area: string;
  lat: number;
  lng: number;
  occurredAt: string;
}

export interface RideDTO {
  id: string;
  startLocation: string;
  endLocation: string;
  vehicleType: string;
  vehicleNumber: string;
  status: "active" | "completed";
  startedAt: string;
  endedAt: string | null;
  startLat: number | null;
  startLng: number | null;
  endLat: number | null;
  endLng: number | null;
  incidentCount: number;
}

export interface SosAlertDTO {
  id: string;
  status: SosStatus;
  lat: number;
  lng: number;
  area: string;
  commuterName: string;
  guardianName: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ContactDTO {
  id: string;
  name: string;
  relation: string;
  phone: string;
}

export interface ProbabilityDTO {
  probability: number;
  riskLevel: RiskLevel;
  hour: number;
  lat: number;
  lng: number;
  trainedOn: number;
}

export interface StatsDTO {
  counts: {
    incidentsTotal: number;
    incidents24h: number;
    sosActive: number;
    sosTotal: number;
    resolutionRate: number;
    avgResponseMins: number;
    ridesTotal: number;
    contactsTotal: number;
  };
  byHour: { hour: number; count: number }[];
  byCategory: { category: string; count: number }[];
}
