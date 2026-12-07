export enum StatutTournee {
  EN_COURS_DE_LIVRAISON = 'EN_COURS_DE_LIVRAISON',
  ACTIVE = 'ACTIVE',
  EN_ATTENTE = 'EN_ATTENTE',
}

export interface Livreur {
  id: number;
  nom: string;
  telephone: string;
  vehiculeType: string;
  matricule: string;
}

export interface TourneeCard {
  id: number;
  code: string;
  gpsActif: boolean;
  statut: StatutTournee;
  livreur: Livreur;
  zone: string;
  dernierePosition: string;
  derniereMiseAJour: string;
  colisLivres: number;
  colisTotal: number;
  latitude: number;
  longitude: number;
}

export interface KpiStats {
  totalColis: number;
  colisCeMois: number;
  totalLivreurs: number;
  livreursDisponibles: number;
  tourneesActives: number;
  tourneesEnAttente: number;
  tauxLivraison: number;
  periodeTaux: string;
}
