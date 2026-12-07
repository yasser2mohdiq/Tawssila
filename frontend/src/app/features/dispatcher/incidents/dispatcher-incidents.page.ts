import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ApiIncident } from '../../../core/models/backend';
import { WorkspaceApi } from '../../../core/services/workspace-api';

@Component({
  selector: 'app-dispatcher-incidents-page',
  standalone: true,
  imports: [DatePipe, FormsModule, MatIconModule],
  templateUrl: './dispatcher-incidents.page.html',
  styleUrl: './dispatcher-incidents.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DispatcherIncidentsPage implements OnInit {
  private readonly api = inject(WorkspaceApi);

  readonly incidents = signal<ApiIncident[]>([]);
  readonly loading = signal(true);
  readonly onlyPending = signal(false);
  readonly message = signal('');
  readonly error = signal('');
  readonly dateByIncident = signal<Record<number, string>>({});

  readonly pendingCount = computed(
    () => this.incidents().filter((i) => !i.reprogrammeLe).length,
  );

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.api.incidents(this.onlyPending()).subscribe({
      next: (rows) => {
        this.incidents.set(rows);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Impossible de charger les incidents.');
        this.loading.set(false);
      },
    });
  }

  setFilter(pending: boolean): void {
    this.onlyPending.set(pending);
    this.load();
  }

  setDate(id: number, value: string): void {
    this.dateByIncident.update((map) => ({ ...map, [id]: value }));
  }

  dateFor(id: number): string {
    return this.dateByIncident()[id] ?? new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  }

  reprogrammer(inc: ApiIncident): void {
    const date = this.dateFor(inc.id);
    if (!date) {
      this.error.set('Veuillez choisir une date de reprogrammation.');
      return;
    }
    this.error.set('');
    this.message.set('');
    this.api.reprogrammerIncident(inc.id, date).subscribe({
      next: (updated) => {
        this.incidents.update((list) => list.map((row) => (row.id === updated.id ? updated : row)));
        this.message.set(`Incident #${inc.id} reprogrammé pour le ${date}.`);
      },
      error: (err: { error?: { message?: string } }) => {
        this.error.set(err.error?.message ?? 'Reprogrammation impossible.');
      },
    });
  }

  typeLabel(type: string): string {
    return (
      ({
        CLIENT_ABSENT: 'Client absent',
        ADRESSE_INTROUVABLE: 'Adresse introuvable',
        COLIS_ENDOMMAGE: 'Colis endommagé',
        AUTRE: 'Autre',
      } as Record<string, string>)[type] ?? type
    );
  }
}
