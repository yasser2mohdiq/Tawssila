import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { timer } from 'rxjs';
import { ApiDocument, ApiUserRow } from '../../../core/models/backend';
import { UserRole } from '../../../core/models/user';
import { WorkspaceApi } from '../../../core/services/workspace-api';
import { KpiCardComponent } from '../../../shared/components/kpi-card/kpi-card';

type RoleFilter = 'ALL' | 'PENDING' | UserRole;

@Component({
  selector: 'app-admin-users-page',
  standalone: true,
  imports: [DatePipe, FormsModule, MatIconModule, KpiCardComponent],
  templateUrl: './admin-users.page.html',
  styleUrl: './admin-users.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminUsersPage implements OnInit {
  private readonly api = inject(WorkspaceApi);
  private readonly destroyRef = inject(DestroyRef);

  readonly users = signal<ApiUserRow[]>([]);
  readonly selectedCourier = signal<ApiUserRow | null>(null);
  readonly courierDocuments = signal<ApiDocument[]>([]);
  readonly loadingDocuments = signal(false);
  readonly loading = signal(true);
  readonly message = signal('');
  readonly error = signal('');
  readonly roleFilter = signal<RoleFilter>('ALL');
  readonly search = signal('');

  readonly showCreateForm = signal(false);
  readonly newNom = signal('');
  readonly newEmail = signal('');
  readonly newPassword = signal('');
  readonly newTelephone = signal('');
  readonly newRole = signal<UserRole>('DISPATCHER');
  readonly creating = signal(false);

  readonly total = computed(() => this.users().length);
  readonly clientsCount = computed(() => this.users().filter((u) => u.role === 'CLIENT').length);
  readonly livreursCount = computed(() => this.users().filter((u) => u.role === 'LIVREUR').length);
  readonly pendingCount = computed(() => this.users().filter((u) => !u.actif).length);
  readonly missingCourierDocuments = computed(() => {
    const submitted = new Set(this.courierDocuments().map((document) => document.type));
    return this.requiredCourierDocuments.filter((type) => !submitted.has(type));
  });
  readonly requiredCourierDocuments = [
    'CIN',
    'PERMIS_CONDUIRE',
    'CARTE_GRISE',
    'ASSURANCE',
  ] as const;

  readonly filteredUsers = computed(() => {
    const filter = this.roleFilter();
    const q = this.search().trim().toLowerCase();
    return this.users().filter((u) => {
      if (filter === 'PENDING' && u.actif) {
        return false;
      }
      if (filter !== 'ALL' && filter !== 'PENDING' && u.role !== filter) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        u.nom.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.telephone ?? '').toLowerCase().includes(q)
      );
    });
  });

  ngOnInit(): void {
    this.load(true);
    timer(15000, 15000)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.load(false));
  }

  load(showSpinner = true): void {
    if (showSpinner) {
      this.loading.set(true);
    }
    this.error.set('');
    this.api.users().subscribe({
      next: (rows) => {
        this.users.set(rows);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Impossible de charger la liste des utilisateurs.');
        this.loading.set(false);
      },
    });
  }

  toggleActive(user: ApiUserRow): void {
    this.message.set('');
    this.error.set('');
    this.api.setActive(user.id, !user.actif).subscribe({
      next: (updated) => {
        this.users.update((list) =>
          list.map((row) => (row.id === updated.id ? { ...row, actif: updated.actif } : row)),
        );
        this.message.set(
          updated.actif
            ? `${updated.nom} a été activé(e).`
            : `${updated.nom} a été désactivé(e).`,
        );
      },
      error: (err: { error?: { message?: string } }) => {
        this.error.set(err.error?.message ?? 'Action impossible sur cet utilisateur.');
      },
    });
  }

  inspectCourier(user: ApiUserRow): void {
    if (this.selectedCourier()?.id === user.id) {
      this.selectedCourier.set(null);
      this.courierDocuments.set([]);
      return;
    }
    this.selectedCourier.set(user);
    this.courierDocuments.set([]);
    this.loadingDocuments.set(true);
    this.error.set('');
    this.api.adminCourierDocuments(user.id).subscribe({
      next: (documents) => {
        this.courierDocuments.set(documents);
        this.loadingDocuments.set(false);
      },
      error: (err: { error?: { message?: string } }) => {
        this.error.set(err.error?.message ?? 'Impossible de charger le dossier du livreur.');
        this.loadingDocuments.set(false);
      },
    });
  }

  downloadCourierDocument(courierDocument: ApiDocument): void {
    const courier = this.selectedCourier();
    if (!courier) {
      return;
    }
    this.api.downloadAdminCourierDocument(courier.id, courierDocument.id).subscribe({
      next: (file) => {
        const url = URL.createObjectURL(file);
        const anchor = window.document.createElement('a');
        anchor.href = url;
        anchor.download = courierDocument.nomFichier;
        anchor.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      },
      error: () => this.error.set('Impossible de télécharger cette pièce justificative.'),
    });
  }

  courierDocumentLabel(type: string): string {
    return (
      {
        CIN: 'Carte nationale (CIN)',
        PERMIS_CONDUIRE: 'Permis de conduire',
        CARTE_GRISE: 'Carte grise',
        ASSURANCE: "Attestation d'assurance",
      }[type] ?? type
    );
  }

  createUser(): void {
    if (!this.newNom().trim() || !this.newEmail().trim() || this.newPassword().length < 8) {
      this.error.set('Veuillez remplir nom, email et mot de passe (min. 8 caractères).');
      return;
    }
    this.creating.set(true);
    this.error.set('');
    this.message.set('');
    this.api
      .createUser({
        nom: this.newNom().trim(),
        email: this.newEmail().trim(),
        motDePasse: this.newPassword(),
        telephone: this.newTelephone().trim() || undefined,
        role: this.newRole(),
      })
      .subscribe({
        next: (created) => {
          this.users.update((list) => [created, ...list]);
          this.message.set(`Compte ${created.nom} (${this.roleLabel(created.role)}) créé.`);
          this.newNom.set('');
          this.newEmail.set('');
          this.newPassword.set('');
          this.newTelephone.set('');
          this.showCreateForm.set(false);
          this.creating.set(false);
        },
        error: (err: { error?: { message?: string } }) => {
          this.error.set(err.error?.message ?? 'Création impossible.');
          this.creating.set(false);
        },
      });
  }

  roleLabel(role: string): string {
    return (
      ({
        ADMIN: 'Admin',
        DISPATCHER: 'Dispatcher',
        LIVREUR: 'Livreur',
        CLIENT: 'Client',
      } as Record<string, string>)[role] ?? role
    );
  }
}
