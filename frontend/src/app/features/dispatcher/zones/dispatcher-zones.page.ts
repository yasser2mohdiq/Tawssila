import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ApiZone } from '../../../core/models/backend';
import { WorkspaceApi } from '../../../core/services/workspace-api';

@Component({
  selector: 'app-dispatcher-zones-page',
  standalone: true,
  imports: [FormsModule, MatIconModule],
  templateUrl: './dispatcher-zones.page.html',
  styleUrl: './dispatcher-zones.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DispatcherZonesPage implements OnInit {
  private readonly api = inject(WorkspaceApi);

  readonly zones = signal<ApiZone[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly message = signal('');
  readonly error = signal('');

  readonly editingId = signal<number | null>(null);
  readonly nom = signal('');
  readonly tarifBase = signal<number | null>(25);
  readonly prixParKm = signal<number | null>(3);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.api.dispatcherZones().subscribe({
      next: (list) => {
        this.zones.set(list);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Impossible de charger les zones de livraison.');
        this.loading.set(false);
      },
    });
  }

  save(): void {
    const name = this.nom().trim();
    const base = Number(this.tarifBase());
    const perKm = this.prixParKm() !== null && this.prixParKm() !== undefined ? Number(this.prixParKm()) : null;

    if (!name || !Number.isFinite(base) || base <= 0) {
      this.error.set('Veuillez saisir un nom de zone et un tarif de base valide (> 0).');
      return;
    }

    this.saving.set(true);
    this.error.set('');
    this.message.set('');
    const id = this.editingId();
    const payload = { nom: name, tarifBase: base, prixParKm: perKm };
    const req = id ? this.api.updateZone(id, payload) : this.api.createZone(payload);

    req.subscribe({
      next: () => {
        this.message.set(id ? 'Zone mise à jour.' : 'Zone créée avec succès.');
        this.resetForm();
        this.saving.set(false);
        this.load();
      },
      error: (err: { error?: { message?: string } }) => {
        this.error.set(err.error?.message ?? 'Opération impossible sur la zone.');
        this.saving.set(false);
      },
    });
  }

  edit(zone: ApiZone): void {
    this.editingId.set(zone.id);
    this.nom.set(zone.nom);
    this.tarifBase.set(zone.tarifBase);
    this.prixParKm.set(zone.prixParKm);
    this.message.set('');
    this.error.set('');
  }

  remove(id: number): void {
    this.error.set('');
    this.message.set('');
    this.api.deleteZone(id).subscribe({
      next: () => {
        this.zones.update((list) => list.filter((z) => z.id !== id));
        this.message.set('Zone supprimée.');
      },
      error: (err: { error?: { message?: string } }) => {
        this.error.set(err.error?.message ?? 'Suppression impossible (zone utilisée par des commandes).');
      },
    });
  }

  resetForm(): void {
    this.editingId.set(null);
    this.nom.set('');
    this.tarifBase.set(25);
    this.prixParKm.set(3);
  }
}
