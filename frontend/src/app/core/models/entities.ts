export type Statut = 'EN_ATTENTE' | 'CONFIRME' | 'PRIS_EN_CHARGE' | 'EN_TRANSIT' | 'EN_COURS_DE_LIVRAISON' | 'LIVRE' | 'ECHEC_LIVRAISON' | 'RETOURNE' | 'ANNULE';
export type StatutColis = Statut;
export interface StatutMeta { label: string; color: string; background: string; }
export const STATUT_META: Record<Statut, StatutMeta> = {
  EN_ATTENTE: { label: 'En attente', color: '#93640c', background: '#fff4df' },
  CONFIRME: { label: 'Confirmé', color: '#2865a0', background: '#e8f2ff' },
  PRIS_EN_CHARGE: { label: 'Pris en charge', color: '#2865a0', background: '#e8f2ff' },
  EN_TRANSIT: { label: 'En transit', color: '#2865a0', background: '#e8f2ff' },
  EN_COURS_DE_LIVRAISON: { label: 'En cours de livraison', color: '#2865a0', background: '#e8f2ff' },
  LIVRE: { label: 'Livré', color: '#20734a', background: '#e6f6ed' },
  ECHEC_LIVRAISON: { label: 'Échec de livraison', color: '#a53c3c', background: '#ffeded' },
  RETOURNE: { label: 'Retourné', color: '#a53c3c', background: '#ffeded' },
  ANNULE: { label: 'Annulé', color: '#a53c3c', background: '#ffeded' },
};
export interface Adresse { rue: string; ville: string; codePostal: string; }
export interface Client { id: string; nom: string; telephone: string; email: string; adresses: Adresse[]; }
export interface Livreur { id: string; nom: string; cin: string; telephone: string; typeVehicule: string; zone: string; disponible: boolean; nbColisEnCours: number; tauxReussite: number; }
export interface HistoriqueStatut { statut: Statut; date: string; commentaire: string; }
export type StatutHistorique = HistoriqueStatut;
export interface Colis { id: string; trackingNumber: string; expediteur: Client; destinataire: Client; adresseCollecte: Adresse; adresseLivraison: Adresse; poids: number; dimensions: string; typeColis: string; tarif: number; statut: Statut; historiqueStatuts: HistoriqueStatut[]; livreurId?: string; paiement: { mode: 'COD' | 'CARTE' | 'VIREMENT'; statut: 'PAYE' | 'IMPAYE' | 'REMBOURSE' }; dateCreation: string; }
export type Commande = Colis;
export interface Facture { id: string; numero: string; date: string; montant: number; statut: 'PAYE' | 'IMPAYE'; commandeId: string; }
export interface Tournee { id: string; livreurId: string; date: string; colis: string[]; ordre: string[]; statut: string; bilan: { livres: number; echecs: number; retours: number }; }
export interface Incident { id: string; colisId: string; type: 'CLIENT_ABSENT' | 'ADRESSE_INTROUVABLE' | 'COLIS_ENDOMMAGE'; description: string; date: string; reprogrammationDate?: string; }
export interface Paiement { id: string; colisId: string; mode: 'COD' | 'CARTE' | 'VIREMENT'; statut: 'PAYE' | 'IMPAYE' | 'REMBOURSE'; montant: number; }
