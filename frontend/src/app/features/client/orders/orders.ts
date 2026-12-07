import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import {
  ApiAdresse,
  ApiCommande,
  ApiHistorique,
  ApiModePaiement,
  ApiZone,
} from '../../../core/models/backend';
import { WorkspaceApi } from '../../../core/services/workspace-api';

@Component({
  imports: [FormsModule, DatePipe, MatIconModule, RouterLink],
  selector: 'app-orders',
  styleUrl: './orders.scss',
  templateUrl: './orders.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Orders implements OnInit {
  private readonly api = inject(WorkspaceApi);

  readonly orders = signal<ApiCommande[]>([]);
  readonly zones = signal<ApiZone[]>([]);
  readonly savedAdresses = signal<ApiAdresse[]>([]);
  readonly message = signal('');
  readonly error = signal('');

  readonly departure = signal('');
  readonly arrival = signal('');
  readonly description = signal('');
  readonly zoneId = signal(0);
  readonly modePaiement = signal<ApiModePaiement>('COD');
  readonly distanceKm = signal<number | null>(null);
  readonly loading = signal(false);

  readonly activeHistoryId = signal<number | null>(null);
  readonly history = signal<ApiHistorique[]>([]);

  readonly activeAvisOrderId = signal<number | null>(null);
  readonly avisNote = signal(5);
  readonly avisCommentaire = signal('');

  ngOnInit(): void {
    this.load();
    this.api.zones().subscribe({
      next: (value) => {
        this.zones.set(value);
        this.zoneId.set(value[0]?.id ?? 0);
      },
      error: (error) => this.showError(error),
    });
    this.api.adresses().subscribe({
      next: (addrs) => this.savedAdresses.set(addrs),
      error: () => {
        // Ignore silent saved addresses error
      },
    });
  }

  load(): void {
    this.api.clientOrders().subscribe({
      next: (value) => this.orders.set(value),
      error: (error) => this.showError(error),
    });
  }

  applySavedAddress(target: 'depart' | 'arrivee', adresseId: number): void {
    const addr = this.savedAdresses().find((a) => a.id === adresseId);
    if (!addr) return;
    const formatted = `${addr.rue}, ${addr.ville}${addr.codePostal ? ' ' + addr.codePostal : ''}`;
    if (target === 'depart') {
      this.departure.set(formatted);
    } else {
      this.arrival.set(formatted);
    }
  }

  create(): void {
    this.loading.set(true);
    this.message.set('');
    this.error.set('');
    this.api
      .createOrder({
        zoneId: this.zoneId(),
        adresseDepart: this.departure(),
        adresseArrivee: this.arrival(),
        description: this.description() || undefined,
        modePaiement: this.modePaiement(),
        distanceKm: this.distanceKm(),
      })
      .subscribe({
        next: (created) => {
          this.message.set(
            `Commande #${created.id} créée (${created.trackingNumber ?? 'en attente de prise en charge'}).`,
          );
          this.departure.set('');
          this.arrival.set('');
          this.description.set('');
          this.distanceKm.set(null);
          this.load();
          this.loading.set(false);
        },
        error: (error) => {
          this.showError(error);
          this.loading.set(false);
        },
      });
  }

  cancel(id: number): void {
    this.message.set('');
    this.error.set('');
    this.api.cancelOrder(id).subscribe({
      next: () => {
        this.message.set('Commande annulée.');
        this.load();
      },
      error: (error) => this.showError(error),
    });
  }

  toggleHistory(id: number): void {
    if (this.activeHistoryId() === id) {
      this.activeHistoryId.set(null);
      return;
    }
    this.activeHistoryId.set(id);
    this.api.history(id).subscribe({
      next: (rows) => this.history.set(rows),
      error: () => this.history.set([]),
    });
  }

  openAvis(orderId: number): void {
    this.activeAvisOrderId.set(this.activeAvisOrderId() === orderId ? null : orderId);
    this.avisNote.set(5);
    this.avisCommentaire.set('');
  }

  submitAvis(orderId: number): void {
    this.message.set('');
    this.error.set('');
    this.api
      .createAvis(orderId, {
        note: this.avisNote(),
        commentaire: this.avisCommentaire().trim() || undefined,
      })
      .subscribe({
        next: () => {
          this.message.set('Merci ! Votre avis a bien été enregistré.');
          this.activeAvisOrderId.set(null);
        },
        error: (error) => this.showError(error),
      });
  }

  label(status: string): string {
    return (
      ({
        CREEE: 'Créée',
        ASSIGNEE: 'Assignée',
        EN_COURS: 'En cours',
        LIVREE: 'Livrée',
        ANNULEE: 'Annulée',
      } as Record<string, string>)[status] ?? status
    );
  }

  private showError(error: { error?: { message?: string } }): void {
    this.error.set(error.error?.message ?? 'Une erreur est survenue auprès du serveur.');
  }
}
