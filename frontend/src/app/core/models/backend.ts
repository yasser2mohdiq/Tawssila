import { UserRole } from './user';

/** Enums and DTO shapes currently declared by the Spring Boot API. */
export type ApiCommandeStatus = 'CREEE' | 'ASSIGNEE' | 'EN_COURS' | 'LIVREE' | 'ANNULEE';
export type ApiVehicleType = 'VELO' | 'MOTO' | 'VOITURE' | 'CAMIONNETTE';

export interface ApiCommande {
  id: number;
  clientId: number;
  clientNom: string;
  livreurId: number | null;
  livreurNom: string | null;
  zoneId: number;
  zoneNom: string;
  trackingNumber: string;
  adresseDepart: string;
  adresseArrivee: string;
  description: string | null;
  statut: ApiCommandeStatus;
  tarif: number;
  creeLe: string;
  assigneeLe: string | null;
  demarreeLe: string | null;
  livreeLe: string | null;
  annuleeLe: string | null;
}

export interface ApiZone { id: number; nom: string; tarifBase: number; }
export interface ApiVehicle { id: number; type: ApiVehicleType; matricule: string; }
export interface ApiUser { id: number; email: string; nom: string; telephone: string | null; role: UserRole; actif: boolean; }
export interface ApiUserRow { id: number; email: string; nom: string; telephone: string | null; role: string; actif: boolean; }
export interface ApiTournee { id: number; livreurId: number; livreurNom: string; date: string; statut: string; commandeIds: number[]; }
