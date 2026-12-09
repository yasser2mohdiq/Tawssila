import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { HistoriqueStatut } from '../../../core/models/entities';
import { StatusChip } from '../../status-chip/status-chip';

@Component({
  selector: 'app-status-timeline',
  standalone: true,
  imports: [DatePipe, StatusChip],
  templateUrl: './status-timeline.html',
  styleUrl: './status-timeline.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatusTimelineComponent {
  readonly history = input.required<HistoriqueStatut[]>();
}
