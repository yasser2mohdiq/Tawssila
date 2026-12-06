import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { ApiCommande, ApiUserRow } from '../../../core/models/backend';
import { WorkspaceApi } from '../../../core/services/workspace-api';

@Component({ imports: [MatIconModule, DecimalPipe], selector: 'app-dashboard', styleUrl: './dashboard.scss', templateUrl: './dashboard.html' })
export class Dashboard implements OnInit {
  private readonly api = inject(WorkspaceApi);
  readonly orders = signal<ApiCommande[]>([]);
  readonly couriers = signal<ApiUserRow[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly delivered = computed(() => this.orders().filter(order => order.statut === 'LIVREE').length);
  readonly inProgress = computed(() => this.orders().filter(order => order.statut === 'EN_COURS' || order.statut === 'ASSIGNEE').length);
  readonly pending = computed(() => this.orders().filter(order => order.statut === 'CREEE').length);
  readonly revenue = computed(() => this.orders().reduce((sum, order) => sum + Number(order.tarif || 0), 0));
  readonly completion = computed(() => this.orders().length ? Math.round((this.delivered() / this.orders().length) * 100) : 0);

  ngOnInit(): void {
    this.api.allOrders().subscribe({ next: value => { this.orders.set(value); this.loading.set(false); }, error: () => { this.error.set('Les données du tableau de bord sont indisponibles.'); this.loading.set(false); } });
    this.api.couriers().subscribe({ next: value => this.couriers.set(value), error: () => undefined });
  }

  label(status: string): string { return ({ CREEE: 'En attente', ASSIGNEE: 'Assignée', EN_COURS: 'En cours', LIVREE: 'Livrée', ANNULEE: 'Annulée' } as Record<string, string>)[status] ?? status; }
  initials(value: string): string { return value.split(' ').map(part => part[0]).join('').slice(0, 2).toUpperCase(); }
}
