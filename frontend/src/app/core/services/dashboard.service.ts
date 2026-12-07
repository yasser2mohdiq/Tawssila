import { inject, Injectable, signal } from '@angular/core';
import { catchError, forkJoin, map, Observable, of } from 'rxjs';
import { ApiCommande, ApiLivreur, ApiTournee } from '../models/backend';
import { KpiStats, StatutTournee, TourneeCard } from '../models/dashboard.model';
import { WorkspaceApi } from './workspace-api';

interface LiveSnapshot {
  stats: KpiStats;
  tournees: TourneeCard[];
}

const ZONE_COORDS: Record<string, [number, number]> = {
  'centre-ville': [33.589886, -7.603869],
  maarif: [33.5832, -7.6324],
  anfa: [33.5952, -7.6365],
  périphérie: [33.5418, -7.6412],
  peripherie: [33.5418, -7.6412],
  banlieue: [33.5564, -7.6731],
  rabat: [34.020882, -6.84165],
};

const VEHICLE_LABELS: Record<string, string> = {
  VELO: 'Vélo',
  MOTO: 'Moto Express',
  VOITURE: 'Voiture',
  CAMIONNETTE: 'Camionnette',
};

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly api = inject(WorkspaceApi);

  readonly searchQuery = signal<string>('');
  readonly selectedTourneeId = signal<number | null>(null);
  readonly unreadNotifications = signal<number>(0);

  getLiveSnapshot(): Observable<LiveSnapshot> {
    return forkJoin({
      orders: this.api.allOrders().pipe(catchError(() => of<ApiCommande[]>([]))),
      couriers: this.api.couriers(false).pipe(catchError(() => of<ApiLivreur[]>([]))),
      tours: this.api.tours().pipe(catchError(() => of<ApiTournee[]>([]))),
    }).pipe(
      map(({ orders, couriers, tours }) => {
        const tournees = this.buildTourneeCards(orders, couriers, tours);
        const stats = this.buildStats(orders, couriers, tours, tournees);
        return { stats, tournees };
      }),
    );
  }

  getStats(): Observable<KpiStats> {
    return this.getLiveSnapshot().pipe(map((s) => s.stats));
  }

  getActiveTournees(): Observable<TourneeCard[]> {
    return this.getLiveSnapshot().pipe(map((s) => s.tournees));
  }

  private buildStats(
    orders: ApiCommande[],
    couriers: ApiLivreur[],
    tours: ApiTournee[],
    cards: TourneeCard[],
  ): KpiStats {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    const thirtyDaysAgo = now.getTime() - 30 * 24 * 60 * 60 * 1000;

    const colisCeMois = orders.filter((o) => {
      const created = Date.parse(o.creeLe);
      return !Number.isNaN(created) && created >= startOfMonth;
    }).length;

    const activeCouriers = couriers.filter((c) => c.actif);
    const livreursDisponibles = activeCouriers.filter((c) => c.disponible).length;

    const pendingTours = tours.filter((t) => t.statut === 'PLANIFIEE').length;
    const unassignedOrders = orders.filter((o) => o.statut === 'CREEE').length;
    const activeCardsCount = cards.filter(
      (c) =>
        c.statut === StatutTournee.EN_COURS_DE_LIVRAISON || c.statut === StatutTournee.ACTIVE,
    ).length;

    const recentOrders = orders.filter((o) => {
      const created = Date.parse(o.creeLe);
      return !Number.isNaN(created) && created >= thirtyDaysAgo && o.statut !== 'ANNULEE';
    });
    const deliveredRecent = recentOrders.filter((o) => o.statut === 'LIVREE').length;
    const tauxLivraison =
      recentOrders.length > 0
        ? Math.round((deliveredRecent / recentOrders.length) * 1000) / 10
        : 0;

    return {
      totalColis: orders.length,
      colisCeMois,
      totalLivreurs: couriers.length,
      livreursDisponibles,
      tourneesActives: activeCardsCount,
      tourneesEnAttente: pendingTours + unassignedOrders,
      tauxLivraison,
      periodeTaux: 'dernières 30 jours',
    };
  }

  private buildTourneeCards(
    orders: ApiCommande[],
    couriers: ApiLivreur[],
    tours: ApiTournee[],
  ): TourneeCard[] {
    const orderById = new Map<number, ApiCommande>(orders.map((o) => [o.id, o]));
    const courierById = new Map<number, ApiLivreur>(couriers.map((c) => [c.id, c]));
    const coveredOrderIds = new Set<number>();
    const cards: TourneeCard[] = [];

    for (const tour of tours) {
      if (tour.statut === 'TERMINEE') {
        continue;
      }
      const tourOrders = tour.commandeIds
        .map((id) => orderById.get(id))
        .filter((o): o is ApiCommande => Boolean(o));
      tour.commandeIds.forEach((id) => coveredOrderIds.add(id));

      const livreur = courierById.get(tour.livreurId);
      const delivered = tourOrders.filter((o) => o.statut === 'LIVREE').length;
      const inDelivery = tourOrders.some((o) => o.statut === 'EN_COURS');
      const latestOrder = tourOrders[0];
      const zoneName = latestOrder?.zoneNom ?? livreur?.zoneNom ?? 'Casablanca';
      const [lat, lng] = this.resolveCoords(zoneName, tour.id);

      let statut = StatutTournee.ACTIVE;
      if (tour.statut === 'EN_COURS' || inDelivery) {
        statut = StatutTournee.EN_COURS_DE_LIVRAISON;
      } else if (tour.statut === 'PLANIFIEE') {
        statut = StatutTournee.EN_ATTENTE;
      }

      cards.push({
        id: tour.id,
        code: `TRN-${tour.id}`,
        gpsActif: tour.statut === 'EN_COURS' || inDelivery,
        statut,
        livreur: {
          id: tour.livreurId,
          nom: tour.livreurNom,
          telephone: livreur?.telephone ?? 'Non renseigné',
          vehiculeType: this.formatVehicleType(livreur?.vehiculeType),
          matricule: livreur?.vehiculeMatricule ?? 'Non assigné',
        },
        zone: zoneName,
        dernierePosition: latestOrder?.adresseArrivee ?? zoneName,
        derniereMiseAJour: this.formatRelativeTime(
          latestOrder?.demarreeLe ?? latestOrder?.assigneeLe ?? tour.date,
        ),
        colisLivres: delivered,
        colisTotal: tourOrders.length || tour.commandeIds.length,
        latitude: lat,
        longitude: lng,
      });
    }

    // Group active assigned/in-progress orders that are not inside an explicit Tournee yet
    const ordersByDriver = new Map<number, ApiCommande[]>();
    for (const order of orders) {
      if (
        coveredOrderIds.has(order.id) ||
        !order.livreurId ||
        (order.statut !== 'ASSIGNEE' && order.statut !== 'EN_COURS')
      ) {
        continue;
      }
      const list = ordersByDriver.get(order.livreurId) ?? [];
      list.push(order);
      ordersByDriver.set(order.livreurId, list);
    }

    for (const [livreurId, driverOrders] of ordersByDriver.entries()) {
      const livreur = courierById.get(livreurId);
      const first = driverOrders[0];
      const hasEnCours = driverOrders.some((o) => o.statut === 'EN_COURS');
      const zoneName = first.zoneNom || livreur?.zoneNom || 'Casablanca';
      const syntheticId = 10000 + livreurId;
      const [lat, lng] = this.resolveCoords(zoneName, syntheticId);

      cards.push({
        id: syntheticId,
        code: first.trackingNumber ?? `LIV-${livreurId}`,
        gpsActif: true,
        statut: hasEnCours ? StatutTournee.EN_COURS_DE_LIVRAISON : StatutTournee.ACTIVE,
        livreur: {
          id: livreurId,
          nom: first.livreurNom ?? livreur?.nom ?? `Livreur #${livreurId}`,
          telephone: livreur?.telephone ?? 'Non renseigné',
          vehiculeType: this.formatVehicleType(livreur?.vehiculeType),
          matricule: livreur?.vehiculeMatricule ?? 'Non assigné',
        },
        zone: zoneName,
        dernierePosition: first.adresseArrivee,
        derniereMiseAJour: this.formatRelativeTime(
          first.demarreeLe ?? first.assigneeLe ?? first.creeLe,
        ),
        colisLivres: 0,
        colisTotal: driverOrders.length,
        latitude: lat,
        longitude: lng,
      });
    }

    return cards;
  }

  private formatVehicleType(type?: string | null): string {
    if (!type) return 'Véhicule';
    return VEHICLE_LABELS[type.toUpperCase()] ?? type;
  }

  private resolveCoords(zoneName: string, seed: number): [number, number] {
    const normalized = zoneName.trim().toLowerCase();
    let base: [number, number] = [33.589886, -7.603869];
    for (const [key, coords] of Object.entries(ZONE_COORDS)) {
      if (normalized.includes(key)) {
        base = coords;
        break;
      }
    }
    const deltaLat = ((seed % 7) - 3) * 0.004;
    const deltaLng = (((seed * 3) % 7) - 3) * 0.005;
    return [base[0] + deltaLat, base[1] + deltaLng];
  }

  private formatRelativeTime(isoOrDate?: string | null): string {
    if (!isoOrDate) return 'à l’instant';
    const ts = Date.parse(isoOrDate);
    if (Number.isNaN(ts)) return isoOrDate;
    const diffMin = Math.max(0, Math.floor((Date.now() - ts) / 60000));
    if (diffMin < 1) return 'à l’instant';
    if (diffMin < 60) return `il y a ${diffMin} min`;
    const diffHours = Math.floor(diffMin / 60);
    if (diffHours < 24) return `il y a ${diffHours} h`;
    const diffDays = Math.floor(diffHours / 24);
    return `il y a ${diffDays} j`;
  }

  setSearchQuery(query: string): void {
    this.searchQuery.set(query);
  }

  selectTournee(tourneeId: number | null): void {
    this.selectedTourneeId.set(tourneeId);
  }

  filterTournees(tournees: TourneeCard[], rawQuery: string): TourneeCard[] {
    const query = rawQuery.trim().toLowerCase();
    if (!query) {
      return tournees;
    }
    return tournees.filter((t) => {
      const searchable = [
        t.code,
        t.livreur.nom,
        t.livreur.telephone,
        t.livreur.vehiculeType,
        t.livreur.matricule,
        t.zone,
        t.dernierePosition,
        this.getStatusLabel(t.statut),
      ]
        .join(' ')
        .toLowerCase();
      return searchable.includes(query);
    });
  }

  getStatusLabel(statut: StatutTournee): string {
    switch (statut) {
      case StatutTournee.EN_COURS_DE_LIVRAISON:
        return 'En cours de livraison';
      case StatutTournee.ACTIVE:
        return 'Active';
      case StatutTournee.EN_ATTENTE:
        return 'En attente';
    }
  }

  getStatusColor(statut: StatutTournee): string {
    switch (statut) {
      case StatutTournee.EN_COURS_DE_LIVRAISON:
        return '#2563EB';
      case StatutTournee.ACTIVE:
        return '#16A34A';
      case StatutTournee.EN_ATTENTE:
        return '#6B7280';
    }
  }

  formatNumber(value: number): string {
    return new Intl.NumberFormat('fr-FR').format(value);
  }

  formatPercent(value: number): string {
    return `${value.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`;
  }
}
