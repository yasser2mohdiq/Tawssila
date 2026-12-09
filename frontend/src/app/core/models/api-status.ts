import { ApiCommandeStatus } from './backend';
import { Statut } from './entities';

export const API_COMMANDE_STATUS_TO_STATUT: Record<ApiCommandeStatus, Statut> = {
  CREEE: 'EN_ATTENTE',
  ASSIGNEE: 'PRIS_EN_CHARGE',
  EN_COURS: 'EN_COURS_DE_LIVRAISON',
  LIVREE: 'LIVRE',
  ANNULEE: 'ANNULE',
};

export function apiCommandeStatusToStatut(status: ApiCommandeStatus): Statut {
  return API_COMMANDE_STATUS_TO_STATUT[status];
}
