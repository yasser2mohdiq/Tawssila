import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiCommande, ApiZone } from '../models/backend';

export interface ApiUserRow { id: number; email: string; nom: string; telephone: string | null; role: string; actif: boolean; }
export interface ApiTournee { id: number; livreurNom: string; date: string; statut: string; commandes: ApiCommande[]; }
export interface ApiHistorique { statut: string; date: string; commentaire: string | null; }

@Injectable({ providedIn: 'root' })
export class WorkspaceApi {
  private readonly http = inject(HttpClient);
  private url(path: string): string { return `${environment.apiUrl}${path}`; }
  zones(): Observable<ApiZone[]> { return this.http.get<ApiZone[]>(this.url('/public/zones')); }
  clientOrders(): Observable<ApiCommande[]> { return this.http.get<ApiCommande[]>(this.url('/client/commandes')); }
  createOrder(value: { zoneId: number; adresseDepart: string; adresseArrivee: string; description: string }): Observable<ApiCommande> { return this.http.post<ApiCommande>(this.url('/client/commandes'), value); }
  cancelOrder(id: number): Observable<ApiCommande> { return this.http.post<ApiCommande>(this.url(`/client/commandes/${id}/annuler`), {}); }
  history(id: number): Observable<ApiHistorique[]> { return this.http.get<ApiHistorique[]>(this.url(`/client/commandes/${id}/historique`)); }
  driverOrders(): Observable<ApiCommande[]> { return this.http.get<ApiCommande[]>(this.url('/livreur/commandes')); }
  startDelivery(id: number): Observable<ApiCommande> { return this.http.post<ApiCommande>(this.url(`/livreur/commandes/${id}/demarrer`), {}); }
  deliver(id: number): Observable<ApiCommande> { return this.http.post<ApiCommande>(this.url(`/livreur/commandes/${id}/livrer`), {}); }
  allOrders(): Observable<ApiCommande[]> { return this.http.get<ApiCommande[]>(this.url('/dispatcher/commandes')); }
  couriers(): Observable<ApiUserRow[]> { return this.http.get<ApiUserRow[]>(this.url('/dispatcher/livreurs')); }
  assign(id: number, livreurId: number): Observable<ApiCommande> { return this.http.post<ApiCommande>(this.url(`/dispatcher/commandes/${id}/assigner`), { livreurId }); }
  users(): Observable<ApiUserRow[]> { return this.http.get<ApiUserRow[]>(this.url('/admin/users')); }
  setActive(id: number, actif: boolean): Observable<ApiUserRow> { return this.http.patch<ApiUserRow>(this.url(`/admin/users/${id}/actif?actif=${actif}`), {}); }
  tours(): Observable<ApiTournee[]> { return this.http.get<ApiTournee[]>(this.url('/dispatcher/tournees')); }
  todayTour(): Observable<ApiTournee> { return this.http.get<ApiTournee>(this.url('/livreur/tournees/aujourdhui')); }
  tourAction(action: 'demarrer' | 'terminer'): Observable<ApiTournee> { return this.http.post<ApiTournee>(this.url(`/livreur/tournees/${action}`), {}); }
}
