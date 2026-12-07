import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { StatutTournee } from '../../../core/models/dashboard.model';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  templateUrl: './status-badge.html',
  styleUrl: './status-badge.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatusBadgeComponent {
  readonly statut = input.required<StatutTournee>();

  readonly label = computed(() => {
    switch (this.statut()) {
      case StatutTournee.EN_COURS_DE_LIVRAISON:
        return 'En cours de livraison';
      case StatutTournee.ACTIVE:
        return 'Active';
      case StatutTournee.EN_ATTENTE:
        return 'En attente';
    }
  });
}
