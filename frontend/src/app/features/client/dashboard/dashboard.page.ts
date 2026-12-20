import { DatePipe, DecimalPipe, isPlatformBrowser } from '@angular/common';
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  OnDestroy,
  OnInit,
  PLATFORM_ID,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import * as L from 'leaflet';
import { catchError, EMPTY, interval, startWith, Subscription, switchMap } from 'rxjs';
import { ApiCommande, ApiCommandeStatus, ApiCourierLocation } from '../../../core/models/backend';
import { Statut } from '../../../core/models/entities';
import { ClientPortal } from '../../../core/services/client-portal';
import { WorkspaceApi } from '../../../core/services/workspace-api';
import { StatusChip } from '../../../shared/status-chip/status-chip';

const lifecycle: Statut[] = [
  'EN_ATTENTE',
  'CONFIRME',
  'PRIS_EN_CHARGE',
  'EN_TRANSIT',
  'EN_COURS_DE_LIVRAISON',
  'LIVRE',
];

@Component({
  selector: 'app-client-dashboard',
  standalone: true,
  imports: [DatePipe, DecimalPipe, RouterLink, StatusChip],
  templateUrl: './dashboard.page.html',
  styleUrl: './dashboard.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClientDashboardPage implements AfterViewInit, OnDestroy, OnInit {
  readonly portal = inject(ClientPortal);
  private readonly api = inject(WorkspaceApi);
  private readonly platformId = inject(PLATFORM_ID);

  readonly orders = signal<ApiCommande[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly liveLocation = signal<ApiCourierLocation | null>(null);
  readonly locationLoading = signal(false);
  readonly locationError = signal('');
  readonly liveMapContainer = viewChild<ElementRef<HTMLDivElement>>('liveMap');
  private map: L.Map | null = null;
  private marker: L.CircleMarker | null = null;
  private viewReady = false;
  private locationSubscription: Subscription | null = null;
  readonly total = computed(() => this.orders().length);
  readonly active = computed(
    () => this.orders().filter((order) => ['ASSIGNEE', 'EN_COURS'].includes(order.statut)).length,
  );
  readonly delivered = computed(
    () => {
      const currentMonth = new Date();
      return this.orders().filter((order) => {
        if (order.statut !== 'LIVREE' || !order.livreeLe) return false;
        const deliveredAt = new Date(order.livreeLe);
        return (
          deliveredAt.getFullYear() === currentMonth.getFullYear() &&
          deliveredAt.getMonth() === currentMonth.getMonth()
        );
      }).length;
    },
  );
  readonly pending = computed(
    () => this.orders().filter((order) => order.statut === 'CREEE').length,
  );
  readonly totalSpent = computed(() =>
    this.orders()
      .filter((order) => order.statut === 'LIVREE')
      .reduce((sum, order) => sum + Number(order.tarif || 0), 0),
  );
  readonly inProgress = computed(() =>
    [...this.orders()]
      .filter((order) => ['ASSIGNEE', 'EN_COURS'].includes(order.statut))
      .sort((a, b) => b.creeLe.localeCompare(a.creeLe))
      .slice(0, 3),
  );
  readonly trackingOrder = computed(
    () => this.orders().find((order) => order.statut === 'EN_COURS') ?? null,
  );

  constructor() {
    effect(() => {
      const location = this.liveLocation();
      const order = this.trackingOrder();
      if (!this.viewReady || !isPlatformBrowser(this.platformId) || !order) return;
      queueMicrotask(() => this.syncMap(location));
    });
  }

  ngAfterViewInit(): void {
    this.viewReady = true;
    if (isPlatformBrowser(this.platformId) && this.trackingOrder()) {
      this.syncMap(this.liveLocation());
    }
  }

  ngOnInit(): void {
    this.portal.orders().subscribe({
      next: (orders) => {
        this.orders.set(orders);
        const order = orders.find((row) => row.statut === 'EN_COURS');
        if (order) this.startLocationPolling(order.id);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Impossible de charger vos colis pour le moment.');
        this.loading.set(false);
      },
    });
  }

  ngOnDestroy(): void {
    this.locationSubscription?.unsubscribe();
    this.map?.remove();
  }

  private startLocationPolling(orderId: number): void {
    this.locationSubscription?.unsubscribe();
    this.locationLoading.set(true);
    this.locationSubscription = interval(5000)
      .pipe(
        startWith(0),
        switchMap(() => this.api.clientCourierLocation(orderId).pipe(
          catchError(() => {
            this.liveLocation.set(null);
            this.locationError.set('Position indisponible. Nouvelle tentative automatique.');
            this.locationLoading.set(false);
            return EMPTY;
          }),
        )),
      )
      .subscribe({
        next: (location) => {
          this.liveLocation.set(location);
          this.locationError.set('');
          this.locationLoading.set(false);
        },

      });
  }

  private syncMap(location: ApiCourierLocation | null): void {
    const container = this.liveMapContainer()?.nativeElement;
    if (!container) return;
    if (!this.map) {
      this.map = L.map(container, { center: [33.5731, -7.5898], zoom: 12, scrollWheelZoom: false });
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap',
        maxZoom: 19,
      }).addTo(this.map);
    }
    if (!location) {
      this.marker?.remove();
      this.marker = null;
      return;
    }
    const coordinates: L.LatLngExpression = [location.latitude, location.longitude];
    if (this.marker) {
      this.marker.setLatLng(coordinates);
    } else {
      this.marker = L.circleMarker(coordinates, {
        radius: 10,
        color: '#ffffff',
        weight: 3,
        fillColor: '#f97316',
        fillOpacity: 1,
      }).addTo(this.map);
    }
    this.map.setView(coordinates, 15);
  }

  progressIndex(status: ApiCommandeStatus): number {
    return lifecycle.indexOf(this.portal.toStatut(status));
  }

  completed(order: ApiCommande, index: number): boolean {
    return this.progressIndex(order.statut) >= index;
  }
}
