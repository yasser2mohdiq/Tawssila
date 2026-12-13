import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ApiNiveauDistance, ApiZone } from '../../../core/models/backend';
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
  readonly niveauxDistance: { value: ApiNiveauDistance; label: string; tarifBase: number }[] = [
    { value: 'MEME_VILLE', label: 'Même ville', tarifBase: 20 },
    { value: 'PROCHE', label: 'Proche (jusqu’à 100 km)', tarifBase: 30 },
    { value: 'MOYEN', label: 'Moyen (100 à 300 km)', tarifBase: 40 },
    { value: 'LOINTAIN', label: 'Lointain (plus de 300 km)', tarifBase: 60 },
  ];
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly message = signal('');
  readonly error = signal('');

  readonly editingId = signal<number | null>(null);
  readonly nom = signal('');
  readonly region = signal('');
  readonly niveauDistance = signal<ApiNiveauDistance | ''>('');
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
    const level = this.niveauDistance() || null;
    const region = this.region().trim();
    const base = level ? this.tarifPourNiveau(level) : Number(this.tarifBase());
    const perKm = this.prixParKm() !== null && this.prixParKm() !== undefined ? Number(this.prixParKm()) : null;

    if (!name || !Number.isFinite(base) || base <= 0) {
      this.error.set('Veuillez saisir un nom de zone et un tarif de base valide (> 0).');
      return;
    }
    if (level && !region) {
      this.error.set('Veuillez préciser la région de la ville.');
      return;
    }

    this.saving.set(true);
    this.error.set('');
    this.message.set('');
    const id = this.editingId();
    const payload = {
      nom: name,
      region: region || null,
      niveauDistance: level,
      tarifBase: base,
      prixParKm: level ? null : perKm,
    };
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
    this.region.set(zone.region ?? '');
    this.niveauDistance.set(zone.niveauDistance ?? '');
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
    this.region.set('');
    this.niveauDistance.set('');
    this.tarifBase.set(25);
    this.prixParKm.set(3);
  }

  onNiveauDistanceChange(level: ApiNiveauDistance | ''): void {
    this.niveauDistance.set(level);
    if (level) this.tarifBase.set(this.tarifPourNiveau(level));
  }

  niveauDistanceLabel(level: ApiNiveauDistance | null | undefined): string {
    return this.niveauxDistance.find((option) => option.value === level)?.label ?? 'Tarif manuel';
  }

  private tarifPourNiveau(level: ApiNiveauDistance): number {
    return this.niveauxDistance.find((option) => option.value === level)?.tarifBase ?? 0;
  }
}
