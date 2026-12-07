import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { TourneeCard } from '../../../core/models/dashboard.model';
import { StatusBadgeComponent } from '../status-badge/status-badge';

@Component({
  selector: 'app-tournee-card',
  standalone: true,
  imports: [MatIconModule, StatusBadgeComponent],
  templateUrl: './tournee-card.html',
  styleUrl: './tournee-card.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TourneeCardComponent {
  readonly tournee = input.required<TourneeCard>();
  readonly selected = input<boolean>(false);
  readonly selectTournee = output<TourneeCard>();

  readonly progressPercent = computed(() => {
    const total = this.tournee().colisTotal;
    if (total <= 0) {
      return 0;
    }
    return Math.min(100, Math.round((this.tournee().colisLivres / total) * 100));
  });

  onSelect(): void {
    this.selectTournee.emit(this.tournee());
  }
}
