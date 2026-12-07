import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ApiAdresse } from '../../../core/models/backend';
import { WorkspaceApi } from '../../../core/services/workspace-api';

@Component({
  selector: 'app-client-adresses-page',
  standalone: true,
  imports: [FormsModule, MatIconModule],
  templateUrl: './client-adresses.page.html',
  styleUrl: './client-adresses.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClientAdressesPage implements OnInit {
  private readonly api = inject(WorkspaceApi);

  readonly adresses = signal<ApiAdresse[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly message = signal('');
  readonly error = signal('');

  readonly editingId = signal<number | null>(null);
  readonly libelle = signal('');
  readonly rue = signal('');
  readonly ville = signal('Casablanca');
  readonly codePostal = signal('');
  readonly principale = signal(false);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.api.adresses().subscribe({
      next: (rows) => {
        this.adresses.set(rows);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Impossible de charger vos adresses enregistrées.');
        this.loading.set(false);
      },
    });
  }

  save(): void {
    const street = this.rue().trim();
    const city = this.ville().trim();
    if (!street || !city) {
      this.error.set('La rue et la ville sont obligatoires.');
      return;
    }

    this.saving.set(true);
    this.error.set('');
    this.message.set('');
    const payload = {
      libelle: this.libelle().trim() || undefined,
      rue: street,
      ville: city,
      codePostal: this.codePostal().trim() || undefined,
      principale: this.principale(),
    };
    const id = this.editingId();
    const req = id ? this.api.updateAdresse(id, payload) : this.api.createAdresse(payload);

    req.subscribe({
      next: () => {
        this.message.set(id ? 'Adresse mise à jour.' : 'Adresse enregistrée.');
        this.resetForm();
        this.saving.set(false);
        this.load();
      },
      error: (err: { error?: { message?: string } }) => {
        this.error.set(err.error?.message ?? "Impossible d'enregistrer l'adresse.");
        this.saving.set(false);
      },
    });
  }

  edit(addr: ApiAdresse): void {
    this.editingId.set(addr.id);
    this.libelle.set(addr.libelle ?? '');
    this.rue.set(addr.rue);
    this.ville.set(addr.ville);
    this.codePostal.set(addr.codePostal ?? '');
    this.principale.set(addr.principale);
  }

  remove(id: number): void {
    this.error.set('');
    this.message.set('');
    this.api.deleteAdresse(id).subscribe({
      next: () => {
        this.adresses.update((list) => list.filter((a) => a.id !== id));
        this.message.set('Adresse supprimée.');
      },
      error: (err: { error?: { message?: string } }) => {
        this.error.set(err.error?.message ?? 'Suppression impossible.');
      },
    });
  }

  resetForm(): void {
    this.editingId.set(null);
    this.libelle.set('');
    this.rue.set('');
    this.ville.set('Casablanca');
    this.codePostal.set('');
    this.principale.set(false);
  }
}
