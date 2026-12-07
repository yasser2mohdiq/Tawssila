import { isPlatformBrowser } from '@angular/common';
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  output,
  PLATFORM_ID,
  signal,
  viewChild,
} from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import * as L from 'leaflet';
import { StatutTournee, TourneeCard } from '../../../core/models/dashboard.model';
import { DashboardService } from '../../../core/services/dashboard.service';

const CASABLANCA_CENTER: L.LatLngExpression = [33.5731, -7.5898];
const DEFAULT_ZOOM = 12;

@Component({
  selector: 'app-live-tracking-panel',
  standalone: true,
  imports: [MatIconModule],
  templateUrl: './live-tracking-panel.html',
  styleUrl: './live-tracking-panel.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LiveTrackingPanelComponent implements AfterViewInit {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);
  private readonly dashboardService = inject(DashboardService);

  readonly tournees = input<TourneeCard[]>([]);
  readonly selectedTourneeId = input<number | null>(null);
  readonly tourneeSelected = output<number>();

  readonly mapContainer = viewChild<ElementRef<HTMLDivElement>>('mapContainer');
  readonly expanded = signal(false);

  private map: L.Map | null = null;
  private markerLayer: L.LayerGroup | null = null;
  private markersById = new Map<number, L.CircleMarker>();
  private viewReady = false;

  constructor() {
    effect(() => {
      const items = this.tournees();
      const selectedId = this.selectedTourneeId();

      if (!this.viewReady || !isPlatformBrowser(this.platformId)) {
        return;
      }

      if (items.length === 0) {
        this.destroyMap();
        return;
      }

      queueMicrotask(() => {
        this.ensureMapInitialized();
        this.syncMarkers(items, selectedId);
      });
    });

    this.destroyRef.onDestroy(() => {
      this.destroyMap();
    });
  }

  ngAfterViewInit(): void {
    this.viewReady = true;
    if (isPlatformBrowser(this.platformId) && this.tournees().length > 0) {
      this.ensureMapInitialized();
      this.syncMarkers(this.tournees(), this.selectedTourneeId());
    }
  }

  toggleExpand(): void {
    this.expanded.update((value) => !value);
    setTimeout(() => {
      this.map?.invalidateSize();
    }, 80);
  }

  private ensureMapInitialized(): void {
    if (this.map) {
      return;
    }
    const containerEl = this.mapContainer()?.nativeElement;
    if (!containerEl) {
      return;
    }

    try {
      this.map = L.map(containerEl, {
        center: CASABLANCA_CENTER,
        zoom: DEFAULT_ZOOM,
        zoomControl: true,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap',
        maxZoom: 19,
      }).addTo(this.map);

      this.markerLayer = L.layerGroup().addTo(this.map);
    } catch {
      this.map = null;
      this.markerLayer = null;
    }
  }

  private syncMarkers(tournees: TourneeCard[], selectedId: number | null): void {
    if (!this.map || !this.markerLayer) {
      return;
    }

    this.markerLayer.clearLayers();
    this.markersById.clear();

    for (const tournee of tournees) {
      const color = this.dashboardService.getStatusColor(tournee.statut);
      const isSelected = tournee.id === selectedId;

      const marker = L.circleMarker([tournee.latitude, tournee.longitude], {
        radius: isSelected ? 10 : 8,
        fillColor: color,
        color: '#ffffff',
        weight: isSelected ? 3 : 2,
        opacity: 1,
        fillOpacity: 0.95,
      });

      const statusLabel = this.dashboardService.getStatusLabel(tournee.statut);
      marker.bindPopup(
        `<strong>${tournee.code}</strong><br/>` +
          `${tournee.livreur.nom}<br/>` +
          `<span style="color:${color};font-weight:600">${statusLabel}</span><br/>` +
          `<small>${tournee.dernierePosition}</small>`,
      );

      marker.on('click', () => {
        this.tourneeSelected.emit(tournee.id);
      });

      marker.addTo(this.markerLayer);
      this.markersById.set(tournee.id, marker);

      if (isSelected) {
        this.map.panTo([tournee.latitude, tournee.longitude], { animate: true });
        marker.openPopup();
      }
    }
  }

  private destroyMap(): void {
    if (this.map) {
      this.map.remove();
      this.map = null;
      this.markerLayer = null;
      this.markersById.clear();
    }
  }

  readonly StatutTournee = StatutTournee;
}
