import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, delay, map, of } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Colis, HistoriqueStatut, Statut } from '../models/entities';

const parcours: Statut[] = ['EN_ATTENTE', 'CONFIRME', 'PRIS_EN_CHARGE', 'EN_TRANSIT', 'EN_COURS_DE_LIVRAISON', 'LIVRE'];
const statutsDemo: Statut[] = ['EN_ATTENTE', 'CONFIRME', 'PRIS_EN_CHARGE', 'EN_TRANSIT', 'EN_COURS_DE_LIVRAISON', 'LIVRE', 'ECHEC_LIVRAISON', 'ANNULE'];
const libelles: Record<Statut, string> = {
  EN_ATTENTE: 'Colis créé', CONFIRME: 'Colis confirmé', PRIS_EN_CHARGE: 'Pris en charge', EN_TRANSIT: 'En transit',
  EN_COURS_DE_LIVRAISON: 'En cours de livraison', LIVRE: 'Livré', ECHEC_LIVRAISON: 'Échec de livraison', RETOURNE: 'Retourné', ANNULE: 'Annulé',
};

@Injectable({ providedIn: 'root' })
export class Tracking {
  private readonly http = inject(HttpClient);

  getByTrackingNumber(trackingNumber: string): Observable<Colis | null> {
    if (!environment.USE_MOCK) {
      return this.http.get<Colis>(`${environment.apiUrl}/tracking/${encodeURIComponent(trackingNumber)}`);
    }
    const match = /^TWS-2026-(\d{4})$/.exec(trackingNumber);
    const index = match ? Number(match[1]) : 0;
    if (index < 1 || index > statutsDemo.length) return of(null).pipe(delay(500));

    const statut = statutsDemo[index - 1];
    const history = this.createHistory(statut, index);
    const client = (id: string, nom: string, ville: string) => ({ id, nom, telephone: '', email: '', adresses: [{ rue: '', ville, codePostal: '' }] });
    const parcel: Colis = {
      id: `mock-colis-${index}`, trackingNumber, expediteur: client('exp', 'Expéditeur', index % 2 ? 'Casablanca' : 'Rabat'),
      destinataire: client('dest', 'Destinataire', index % 2 ? 'Marrakech' : 'Tanger'),
      adresseCollecte: { rue: '', ville: index % 2 ? 'Casablanca' : 'Rabat', codePostal: '' },
      adresseLivraison: { rue: '', ville: index % 2 ? 'Marrakech' : 'Tanger', codePostal: '' },
      poids: 1.2, dimensions: '', typeColis: 'Standard', tarif: 0, statut, historiqueStatuts: history,
      paiement: { mode: 'COD', statut: 'IMPAYE' }, dateCreation: history[0]?.date ?? new Date().toISOString(),
    };
    return of(parcel).pipe(delay(550));
  }

  labelFor(status: Statut): string { return libelles[status]; }

  private createHistory(current: Statut, seed: number): HistoriqueStatut[] {
    const terminal = current === 'ECHEC_LIVRAISON' || current === 'ANNULE' || current === 'RETOURNE';
    const lastIndex = terminal ? parcours.indexOf('EN_COURS_DE_LIVRAISON') : parcours.indexOf(current);
    const statuses = parcours.slice(0, Math.max(1, lastIndex + 1));
    if (terminal) statuses.push(current);
    return statuses.map((statut, position) => ({
      statut,
      date: new Date(Date.UTC(2026, 9, 12 + seed, 9 + position * 3, 15)).toISOString(),
      commentaire: statut === 'ECHEC_LIVRAISON' ? 'Le destinataire était absent. Une nouvelle tentative sera planifiée.' : libelles[statut],
    }));
  }
}
