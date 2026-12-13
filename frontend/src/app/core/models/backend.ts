import { UserRole } from './user';

export type ApiCommandeStatus = 'CREEE' | 'ASSIGNEE' | 'EN_COURS' | 'LIVREE' | 'ANNULEE';
export type ApiVehicleType = 'VELO' | 'MOTO' | 'VOITURE' | 'CAMIONNETTE';
export type ApiModePaiement = 'COD' | 'CARTE' | 'VIREMENT';
export type ApiNiveauDistance = 'MEME_VILLE' | 'PROCHE' | 'MOYEN' | 'LOINTAIN';
export type ApiStatutPaiement = 'PAYE' | 'IMPAYE' | 'REMBOURSE';
export type ApiStatutTournee = 'PLANIFIEE' | 'EN_COURS' | 'TERMINEE';
export type ApiTypeIncident =
  | 'CLIENT_ABSENT'
  | 'ADRESSE_INTROUVABLE'
  | 'COLIS_ENDOMMAGE'
  | 'REFUS_DU_COLIS'
  | 'AUTRE';

export interface ApiCommande {
  id: number;
  clientId: number;
  clientNom: string;
  livreurId: number | null;
  livreurNom: string | null;
  zoneId: number;
  zoneNom: string;
  adresseDepart: string;
  adresseArrivee: string;
  description: string | null;
  trackingNumber: string | null;
  statut: ApiCommandeStatus;
  tarif: number;
  distanceKm: number | null;
  poids?: number | null;
  creeLe: string;
  assigneeLe: string | null;
  demarreeLe: string | null;
  livreeLe: string | null;
  annuleeLe: string | null;
  modePaiement: ApiModePaiement | null;
  statutPaiement: ApiStatutPaiement | null;
}

export interface ApiZone {
  id: number;
  nom: string;
  tarifBase: number;
  prixParKm: number | null;
  region?: string | null;
  niveauDistance?: ApiNiveauDistance | null;
}

export interface ApiVehicle {
  id: number;
  type: ApiVehicleType;
  matricule: string;
}

export interface ApiUser {
  id: number;
  email: string;
  nom: string;
  telephone: string | null;
  role: UserRole;
  actif: boolean;
}

export interface ApiUserRow {
  id: number;
  email: string;
  nom: string;
  telephone: string | null;
  role: UserRole | string;
  actif: boolean;
}

export interface ApiPlatformSettings {
  platformName: string;
  hubVille: string;
  supportEmail: string | null;
  supportTelephone: string | null;
  inAppNotificationsEnabled: boolean;
  legalName: string | null;
  legalAddress: string | null;
  ice: string | null;
  taxIdentifier: string | null;
  tradeRegister: string | null;
  vatIdentifier: string | null;
}

export interface ApiDeliveryProof {
  commandeId: number;
  uploadedAt: string;
}

export interface ApiCourierLocation {
  latitude: number;
  longitude: number;
  updatedAt: string;
}

export interface ApiFacture {
  id: number;
  reference: string;
  commandeId: number;
  issuedAt: string;
  montant: number;
  modePaiement: ApiModePaiement | null;
  statutPaiement: ApiStatutPaiement;
}

export interface ApiLivreur {
  id: number;
  nom: string;
  email: string;
  telephone: string | null;
  cin: string | null;
  disponible: boolean;
  actif: boolean;
  zoneId: number | null;
  zoneNom: string | null;
  vehiculeId: number | null;
  vehiculeMatricule: string | null;
  vehiculeType?: ApiVehicleType | string | null;
}

export interface ApiDisponibilite {
  disponible: boolean;
}

export interface ApiTournee {
  id: number;
  livreurId: number;
  livreurNom: string;
  date: string;
  statut: ApiStatutTournee;
  commandeIds: number[];
}

export interface ApiHistorique {
  statut: ApiCommandeStatus;
  date: string;
  commentaire: string | null;
}

export interface ApiAdresse {
  id: number;
  libelle: string | null;
  rue: string;
  ville: string;
  codePostal: string | null;
  principale: boolean;
}

export interface ApiAvis {
  id: number;
  commandeId: number;
  clientNom: string;
  note: number;
  commentaire: string | null;
  createdAt: string;
}

export interface ApiDocument {
  id: number;
  type: string;
  nomFichier: string;
  uploadedAt: string;
}

export interface ApiIncident {
  id: number;
  commandeId: number;
  livreurNom: string;
  type: ApiTypeIncident;
  description: string | null;
  reprogrammeLe: string | null;
  createdAt: string;
}

export interface ApiStatsLivreur {
  totalLivraisons: number;
  totalEchecs: number;
  tauxReussite: number;
}

export interface ApiNotification {
  id: number;
  type: string;
  message: string;
  lue: boolean;
  createdAt: string;
}

export interface ApiTracking {
  trackingNumber: string;
  statut: ApiCommandeStatus;
  zoneNom: string;
  creeLe: string;
  assigneeLe: string | null;
  demarreeLe: string | null;
  livreeLe: string | null;
  annuleeLe: string | null;
  historique: ApiHistorique[];
}
