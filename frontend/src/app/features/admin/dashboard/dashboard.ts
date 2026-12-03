import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { WorkspaceApi, ApiUserRow } from '../../../core/services/workspace-api';
import { PageHeader } from '../../../shared/page-header/page-header';
import { StatCard } from '../../../shared/stat-card/stat-card';

@Component({
  imports: [MatIconModule, MatButtonModule, PageHeader, StatCard],
  selector: 'app-dashboard',
  styleUrl: './dashboard.scss',
  templateUrl: './dashboard.html',
})
export class Dashboard implements OnInit {
  private readonly api = inject(WorkspaceApi);
  readonly users = signal<ApiUserRow[]>([]);
  readonly loading = signal(true);
  readonly message = signal('');

  readonly total = computed(() => this.users().length);
  readonly clients = computed(() => this.users().filter(u => u.role === 'CLIENT').length);
  readonly livreurs = computed(() => this.users().filter(u => u.role === 'LIVREUR').length);
  readonly pendingLivreurs = computed(() => this.users().filter(u => u.role === 'LIVREUR' && !u.actif).length);

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.api.users().subscribe({
      next: value => { this.users.set(value); this.loading.set(false); },
      error: () => { this.message.set('Impossible de charger les utilisateurs.'); this.loading.set(false); }
    });
  }

  toggle(user: ApiUserRow): void {
    this.api.setActive(user.id, !user.actif).subscribe({
      next: updated => {
        this.users.update(list => list.map(u => u.id === updated.id ? { ...u, actif: updated.actif } : u));
        this.message.set(updated.actif ? `${updated.nom} activé.` : `${updated.nom} désactivé.`);
      },
      error: () => this.message.set('Action impossible.')
    });
  }

  roleLabel(role: string): string {
    return ({ ADMIN: 'Admin', DISPATCHER: 'Dispatch', LIVREUR: 'Livreur', CLIENT: 'Client', GESTIONNAIRE: 'Gestionnaire' } as Record<string, string>)[role] ?? role;
  }
}
