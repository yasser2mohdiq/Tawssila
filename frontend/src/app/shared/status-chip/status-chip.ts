import { Component, computed, input } from '@angular/core';
import { STATUT_META, Statut } from '../../core/models/entities';

@Component({
  selector: 'app-status-chip',
  template:
    '<span class="chip" [attr.data-status]="status()" [style.color]="meta().color" [style.background-color]="meta().background">{{ label() || meta().label }}</span>',
  styles: [
    ':host{display:inline-block}.chip{display:inline-flex;padding:5px 10px;border-radius:99px;font-size:12px;font-weight:650;white-space:nowrap}',
  ],
})
export class StatusChip {
  readonly status = input.required<Statut>();
  readonly label = input('');
  readonly meta = computed(() => STATUT_META[this.status()]);
}
