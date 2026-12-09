/**
 * Thin client for Group3F26-Backend.
 *
 * Contract (backend README): every route under /api, auth header X-Auth-Token,
 * errors come back as { "message": "..." }, fields are camelCase, times ISO 8601.
 */

export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8000').replace(/\/+$/, '');

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

type Method = 'GET' | 'POST' | 'PUT';

async function request<T>(method: Method, path: string, token: string | null, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { 'X-Auth-Token': token } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, `Can't reach the server at ${API_URL}. Is the backend running?`);
  }
  const text = await res.text();
  const data = text ? safeJson(text) : null;
  if (!res.ok) {
    const raw = data && typeof data === 'object' ? (data as { message?: unknown }).message : undefined;
    const message = raw ? String(raw) : `Request failed (${res.status}).`;
    throw new ApiError(res.status, message);
  }
  return data as T;
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

// ------------------------------------------------------------------ types

export interface AuthUser {
  driverId: string;
  fullName: string;
  email: string;
  role: string;
}

export interface Vehicle {
  vehicleId: string;
  ownerId: string;
  plate: string;
  make: string;
  model: string;
  label?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface VehicleInput {
  plate: string;
  make: string;
  model: string;
}

export interface DimensionScore {
  key: string;
  name: string;
  score: number;
  penalty: number;
  eventCount: number;
  weight: number;
}

export interface ScoreSnapshot {
  sessionId: string;
  recordedAt: string;
  overallScore: number;
  riskCategory: string;
  ruleVersion: string;
  speedingEpisodes: number;
  hardAccelEvents: number;
  hardBrakeEvents: number;
  dimensions: DimensionScore[];
  latestGps: { speedKmh?: number; latitude?: number; longitude?: number; [k: string]: unknown } | null;
  sampleCount: number;
  elapsedSeconds: number;
}

export interface TripSession {
  sessionId: string;
  driverName: string;
  driverId: string | null;
  startedAt: string;
  endedAt: string | null;
  isActive: boolean;
  status: string;
  vehicleId: string | null;
  vehicleLabel: string | null;
  sampleDataFlag: boolean;
  finalScore: number | null;
  riskCategory: string | null;
  sampleCount: number;
  durationSeconds: number | null;
}

// ------------------------------------------------------------- endpoints

export const api = {
  // Auth (app/api/auth.py)
  login: (email: string, password: string) =>
    request<{ token: string; user: AuthUser }>('POST', '/api/auth/login', null, { email, password }),
  logout: (token: string | null) =>
    request<{ message: string }>('POST', '/api/auth/logout', token),

  // Vehicles (PBI #15, app/api/vehicles.py)
  listVehicles: (token: string | null) => request<Vehicle[]>('GET', '/api/vehicles', token),
  addVehicle: (token: string | null, input: VehicleInput) => request<Vehicle>('POST', '/api/vehicles', token, input),
  updateVehicle: (token: string | null, id: string, input: Partial<VehicleInput>) =>
    request<Vehicle>('PUT', `/api/vehicles/${encodeURIComponent(id)}`, token, input),

  // Trips (PBI #16 / #26, app/api/analytics.py)
  startTrip: (token: string | null, body: { vehicleId?: string; vehicleLabel?: string }) =>
    request<{ session: TripSession; latest: ScoreSnapshot | null }>('POST', '/api/analytics/start', token, body),
  advanceTrip: (token: string | null, sessionId: string) =>
    request<{ snapshot: ScoreSnapshot; isActive: boolean }>('GET', `/api/analytics/advance/${encodeURIComponent(sessionId)}`, token),
  endTrip: (token: string | null, sessionId: string) =>
    request<{ session: TripSession; latest: ScoreSnapshot | null }>('POST', `/api/analytics/end/${encodeURIComponent(sessionId)}`, token),
  /** The caller's newest snapshot (newest of any driver for an Employee); 404 when there are no trips. */
  myLatest: (token: string | null) =>
    request<{ session: TripSession; snapshot: ScoreSnapshot }>('GET', '/api/analytics/latest', token),
  latestSnapshot: (token: string | null, sessionId: string) =>
    request<{ snapshot: ScoreSnapshot }>('GET', `/api/analytics/latest/${encodeURIComponent(sessionId)}`, token),
  history: (token: string | null, limit = 50) =>
    request<{ sessions: TripSession[] }>('GET', `/api/analytics/history?limit=${limit}`, token),
};

export function vehicleLabel(v: Pick<Vehicle, 'plate' | 'make' | 'model'>): string {
  return `${v.make} ${v.model} (${v.plate})`;
}
