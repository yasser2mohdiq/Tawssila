import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { Router, RouterLink } from '@angular/router';
import { WorkspaceApi } from '../../../core/services/workspace-api';
import { ApiZone } from '../../../core/models/backend';

@Component({ imports: [FormsModule, MatIconModule, RouterLink], selector: 'app-new-order', styleUrl: './new-order.scss', templateUrl: './new-order.html' })
export class NewOrder implements OnInit {
  private readonly api = inject(WorkspaceApi);
  private readonly router = inject(Router);
  readonly zones = signal<ApiZone[]>([]);
  readonly zoneId = signal(0);
  readonly departure = signal('');
  readonly arrival = signal('');
  readonly description = signal('');
  readonly loading = signal(false);
  readonly error = signal('');
  ngOnInit(): void { this.api.zones().subscribe({ next: zones => { this.zones.set(zones); this.zoneId.set(zones[0]?.id ?? 0); }, error: () => this.error.set('Impossible de charger les zones de livraison.') }); }
  submit(): void {
    if (!this.zoneId() || !this.departure().trim() || !this.arrival().trim()) { this.error.set('Sélectionnez une zone et renseignez les deux adresses.'); return; }
    this.loading.set(true); this.error.set('');
    this.api.createOrder({ zoneId: this.zoneId(), adresseDepart: this.departure().trim(), adresseArrivee: this.arrival().trim(), description: this.description().trim() }).subscribe({ next: () => void this.router.navigate(['/client'], { queryParams: { created: '1' } }), error: error => { this.loading.set(false); this.error.set(error.error?.message ?? 'La commande n’a pas pu être créée.'); } });
  }
}
