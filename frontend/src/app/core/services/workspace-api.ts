import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ApiAdresse,
  ApiAvis,
  ApiCommande,
  ApiCommandeStatus,
  ApiDocument,
  ApiHistorique,
  ApiIncident,
  ApiLivreur,
  ApiModePaiement,
  ApiNotification,
  ApiStatsLivreur,
  ApiTournee,
  ApiTracking,
  ApiTypeIncident,
  ApiUserRow,
  ApiVehicle,
  ApiVehicleType,
  ApiZone,
} from '../models/backend';
import { UserRole } from '../models/user';

@Injectable({ providedIn: 'root' })
export class WorkspaceApi {
  private readonly http = inject(HttpClient);
  private url(path: string): string {
    return `${environment.apiUrl}${path}`;
  }

  // Public
  zones(): Observable<ApiZone[]> {
    return this.http.get<ApiZone[]>(this.url('/public/zones'));
  }

  track(trackingNumber: string): Observable<ApiTracking> {
    return this.http.get<ApiTracking>(
      this.url(`/public/track/${encodeURIComponent(trackingNumber)}`),
    );
  }

  // Notifications
  notifications(): Observable<ApiNotification[]> {
    return this.http.get<ApiNotification[]>(this.url('/notifications'));
  }

  unreadNotificationsCount(): Observable<number> {
    return this.http.get<number>(this.url('/notifications/unread-count'));
  }

  markNotificationRead(id: number): Observable<ApiNotification> {
    return this.http.patch<ApiNotification>(this.url(`/notifications/${id}/lue`), {});
  }

  markAllNotificationsRead(): Observable<void> {
    return this.http.post<void>(this.url('/notifications/tout-marquer-lu'), {});
  }

  // Client
  clientOrders(): Observable<ApiCommande[]> {
    return this.http.get<ApiCommande[]>(this.url('/client/commandes'));
  }

  clientOrderDetail(id: number): Observable<ApiCommande> {
    return this.http.get<ApiCommande>(this.url(`/client/commandes/${id}`));
  }

  createOrder(value: {
    zoneId: number;
    adresseDepart: string;
    adresseArrivee: string;
    description?: string;
    modePaiement?: ApiModePaiement;
    distanceKm?: number | null;
  }): Observable<ApiCommande> {
    return this.http.post<ApiCommande>(this.url('/client/commandes'), value);
  }

  cancelOrder(id: number): Observable<ApiCommande> {
    return this.http.post<ApiCommande>(this.url(`/client/commandes/${id}/annuler`), {});
  }

  history(id: number): Observable<ApiHistorique[]> {
    return this.http.get<ApiHistorique[]>(this.url(`/client/commandes/${id}/historique`));
  }

  adresses(): Observable<ApiAdresse[]> {
    return this.http.get<ApiAdresse[]>(this.url('/client/adresses'));
  }

  createAdresse(value: {
    libelle?: string;
    rue: string;
    ville: string;
    codePostal?: string;
    principale: boolean;
  }): Observable<ApiAdresse> {
    return this.http.post<ApiAdresse>(this.url('/client/adresses'), value);
  }

  updateAdresse(
    id: number,
    value: {
      libelle?: string;
      rue: string;
      ville: string;
      codePostal?: string;
      principale: boolean;
    },
  ): Observable<ApiAdresse> {
    return this.http.put<ApiAdresse>(this.url(`/client/adresses/${id}`), value);
  }

  deleteAdresse(id: number): Observable<void> {
    return this.http.delete<void>(this.url(`/client/adresses/${id}`));
  }

  createAvis(
    commandeId: number,
    value: { note: number; commentaire?: string },
  ): Observable<ApiAvis> {
    return this.http.post<ApiAvis>(this.url(`/client/commandes/${commandeId}/avis`), value);
  }

  // Livreur
  availableOrders(): Observable<ApiCommande[]> {
    return this.http.get<ApiCommande[]>(this.url('/livreur/commandes/disponibles'));
  }

  acceptOrder(id: number): Observable<ApiCommande> {
    return this.http.post<ApiCommande>(this.url(`/livreur/commandes/${id}/accepter`), {});
  }

  driverOrders(): Observable<ApiCommande[]> {
    return this.http.get<ApiCommande[]>(this.url('/livreur/commandes'));
  }

  startDelivery(id: number): Observable<ApiCommande> {
    return this.http.post<ApiCommande>(this.url(`/livreur/commandes/${id}/demarrer`), {});
  }

  deliver(id: number): Observable<ApiCommande> {
    return this.http.post<ApiCommande>(this.url(`/livreur/commandes/${id}/livrer`), {});
  }

  todayTour(): Observable<ApiTournee> {
    return this.http.get<ApiTournee>(this.url('/livreur/tournees/aujourdhui'));
  }

  tourAction(action: 'demarrer' | 'terminer'): Observable<ApiTournee> {
    return this.http.post<ApiTournee>(this.url(`/livreur/tournees/${action}`), {});
  }

  driverStats(): Observable<ApiStatsLivreur> {
    return this.http.get<ApiStatsLivreur>(this.url('/livreur/stats'));
  }

  driverDocuments(): Observable<ApiDocument[]> {
    return this.http.get<ApiDocument[]>(this.url('/livreur/documents'));
  }

  uploadDriverDocument(type: string, file: File): Observable<ApiDocument> {
    const formData = new FormData();
    formData.append('type', type);
    formData.append('file', file);
    return this.http.post<ApiDocument>(this.url('/livreur/documents'), formData);
  }

  deleteDriverDocument(id: number): Observable<void> {
    return this.http.delete<void>(this.url(`/livreur/documents/${id}`));
  }

  declareIncident(
    commandeId: number,
    value: { type: ApiTypeIncident; description?: string },
  ): Observable<ApiIncident> {
    return this.http.post<ApiIncident>(
      this.url(`/livreur/commandes/${commandeId}/incident`),
      value,
    );
  }

  // Dispatcher & Admin
  allOrders(statut?: ApiCommandeStatus): Observable<ApiCommande[]> {
    const params = statut ? new HttpParams().set('statut', statut) : undefined;
    return this.http.get<ApiCommande[]>(this.url('/dispatcher/commandes'), { params });
  }

  assign(id: number, livreurId: number): Observable<ApiCommande> {
    return this.http.post<ApiCommande>(this.url(`/dispatcher/commandes/${id}/assigner`), {
      livreurId,
    });
  }

  dispatcherOrderHistory(id: number): Observable<ApiHistorique[]> {
    return this.http.get<ApiHistorique[]>(this.url(`/dispatcher/commandes/${id}/historique`));
  }

  couriers(disponibles = false): Observable<ApiLivreur[]> {
    const params = disponibles ? new HttpParams().set('disponibles', 'true') : undefined;
    return this.http.get<ApiLivreur[]>(this.url('/dispatcher/livreurs'), { params });
  }

  courierDocuments(id: number): Observable<ApiDocument[]> {
    return this.http.get<ApiDocument[]>(this.url(`/dispatcher/livreurs/${id}/documents`));
  }

  courierStats(id: number): Observable<ApiStatsLivreur> {
    return this.http.get<ApiStatsLivreur>(this.url(`/dispatcher/livreurs/${id}/stats`));
  }

  dispatcherZones(): Observable<ApiZone[]> {
    return this.http.get<ApiZone[]>(this.url('/dispatcher/zones'));
  }

  createZone(value: {
    nom: string;
    tarifBase: number;
    prixParKm?: number | null;
  }): Observable<ApiZone> {
    return this.http.post<ApiZone>(this.url('/dispatcher/zones'), value);
  }

  updateZone(
    id: number,
    value: { nom: string; tarifBase: number; prixParKm?: number | null },
  ): Observable<ApiZone> {
    return this.http.put<ApiZone>(this.url(`/dispatcher/zones/${id}`), value);
  }

  deleteZone(id: number): Observable<void> {
    return this.http.delete<void>(this.url(`/dispatcher/zones/${id}`));
  }

  tours(): Observable<ApiTournee[]> {
    return this.http.get<ApiTournee[]>(this.url('/dispatcher/tournees'));
  }

  createTour(value: {
    livreurId: number;
    commandeIds: number[];
    date?: string;
  }): Observable<ApiTournee> {
    return this.http.post<ApiTournee>(this.url('/dispatcher/tournees'), value);
  }

  avis(): Observable<ApiAvis[]> {
    return this.http.get<ApiAvis[]>(this.url('/dispatcher/avis'));
  }

  incidents(onlyPending = false): Observable<ApiIncident[]> {
    const path = onlyPending ? '/dispatcher/incidents/non-reprogrammes' : '/dispatcher/incidents';
    return this.http.get<ApiIncident[]>(this.url(path));
  }

  reprogrammerIncident(id: number, reprogrammeLe: string): Observable<ApiIncident> {
    return this.http.post<ApiIncident>(
      this.url(`/dispatcher/incidents/${id}/reprogrammer`),
      { reprogrammeLe },
    );
  }

  // Admin Users & Véhicules
  users(): Observable<ApiUserRow[]> {
    return this.http.get<ApiUserRow[]>(this.url('/admin/users'));
  }

  createUser(value: {
    nom: string;
    email: string;
    motDePasse: string;
    telephone?: string;
    role: UserRole;
  }): Observable<ApiUserRow> {
    return this.http.post<ApiUserRow>(this.url('/admin/users'), value);
  }

  setActive(id: number, actif: boolean): Observable<ApiUserRow> {
    return this.http.patch<ApiUserRow>(this.url(`/admin/users/${id}/actif?actif=${actif}`), {});
  }

  vehicules(): Observable<ApiVehicle[]> {
    return this.http.get<ApiVehicle[]>(this.url('/admin/vehicules'));
  }

  createVehicule(value: { type: ApiVehicleType; matricule: string }): Observable<ApiVehicle> {
    return this.http.post<ApiVehicle>(this.url('/admin/vehicules'), value);
  }

  updateVehicule(
    id: number,
    value: { type: ApiVehicleType; matricule: string },
  ): Observable<ApiVehicle> {
    return this.http.put<ApiVehicle>(this.url(`/admin/vehicules/${id}`), value);
  }

  deleteVehicule(id: number): Observable<void> {
    return this.http.delete<void>(this.url(`/admin/vehicules/${id}`));
  }
}
