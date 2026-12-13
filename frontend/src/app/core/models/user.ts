export type UserRole = 'ADMIN' | 'DISPATCHER' | 'LIVREUR' | 'CLIENT';

export interface User {
  id: number | null;
  nom: string;
  email: string;
  role: UserRole;
  actif?: boolean;
}

/** Exact response returned by POST /api/auth/login and /register. */
export interface AuthResponse {
  token: string;
  refreshToken?: string | null;
  email: string;
  nom: string;
  role: UserRole;
  actif: boolean;
}

/** Exact response returned by GET /api/auth/me. */
export interface BackendUser {
  id: number;
  email: string;
  nom: string;
  telephone: string | null;
  role: UserRole;
  actif: boolean;
  emailVerifie: boolean;
}
