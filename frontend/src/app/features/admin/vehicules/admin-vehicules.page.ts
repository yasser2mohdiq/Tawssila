import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ApiVehicle, ApiVehicleType } from '../../../core/models/backend';
import { WorkspaceApi } from '../../../core/services/workspace-api';

@Component({
  selector: 'app-admin-vehicules-page',
  standalone: true,
  imports: [FormsModule, MatIconModule],
  templateUrl: './admin-vehicules.page.html',
  styleUrl: './admin-vehicules.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminVehiculesPage implements OnInit {
  private readonly api = inject(WorkspaceApi);

  readonly vehicules = signal<ApiVehicle[]>([]);
  readonly loading = signal(true);
  readonly message = signal('');
  readonly error = signal('');

  readonly editingId = signal<number | null>(null);
  readonly type = signal<ApiVehicleType>('MOTO');
  readonly matricule = signal('');

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.api.vehicules().subscribe({
      next: (list) => {
        this.vehicules.set(list);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Impossible de charger les véhicules.');
        this.loading.set(false);
      },
    });
  }

  save(): void {
    const mat = this.matricule().trim();
    if (!mat) {
      this.error.set('Le matricule est obligatoire.');
      return;
    }
    this.error.set('');
    this.message.set('');
    const id = this.editingId();
    const obs = id
      ? this.api.updateVehicule(id, { type: this.type(), matricule: mat })
      : this.api.createVehicule({ type: this.type(), matricule: mat });

    obs.subscribe({
      next: () => {
        this.message.set(id ? 'Véhicule mis à jour.' : 'Véhicule ajouté.');
        this.resetForm();
        this.load();
      },
      error: (err: { error?: { message?: string } }) =>
        this.error.set(err.error?.message ?? 'Opération impossible.'),
    });
  }

  edit(v: ApiVehicle): void {
    this.editingId.set(v.id);
    this.type.set(v.type);
    this.matricule.set(v.matricule);
  }

  remove(id: number): void {
    this.api.deleteVehicule(id).subscribe({
      next: () => {
        this.vehicules.update((list) => list.filter((v) => v.id !== id));
        this.message.set('Véhicule supprimé.');
      },
      error: (err: { error?: { message?: string } }) =>
        this.error.set(err.error?.message ?? 'Suppression impossible.'),
    });
  }

  resetForm(): void {
    this.editingId.set(null);
    this.type.set('MOTO');
    this.matricule.set('');
  }
}
