import { DatePipe, registerLocaleData } from '@angular/common';
import localeFr from '@angular/common/locales/fr';
import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { Colis, Statut } from '../../../core/models/entities';
import { Tracking } from '../../../core/services/tracking';
import { EmptyState } from '../../../shared/empty-state/empty-state';
import { LoadingSpinner } from '../../../shared/loading-spinner/loading-spinner';
import { PageHeader } from '../../../shared/page-header/page-header';
import { StatusChip } from '../../../shared/status-chip/status-chip';

const etapes: Statut[] = ['EN_ATTENTE', 'CONFIRME', 'PRIS_EN_CHARGE', 'EN_TRANSIT', 'EN_COURS_DE_LIVRAISON', 'LIVRE'];
registerLocaleData(localeFr);

@Component({
  selector: 'app-public-tracking',
  imports: [DatePipe, ReactiveFormsModule, RouterLink, MatButtonModule, MatFormFieldModule, MatIconModule, MatInputModule, EmptyState, LoadingSpinner, PageHeader, StatusChip],
  templateUrl: './public-tracking.html',
})
export class PublicTracking {
  private readonly fb = inject(FormBuilder);
  private readonly tracking = inject(Tracking);
  private readonly router = inject(Router);
  readonly loading = signal(false);
  readonly searched = signal(false);
  readonly parcel = signal<Colis | null>(null);
  readonly form = this.fb.nonNullable.group({
    trackingNumber: ['', [Validators.required, Validators.pattern(/^(?:TWS-2026-\d{4}|TAW-[0-9A-F]{10})$/i)]],
  });
  readonly history = computed(() => this.parcel()?.historiqueStatuts ?? []);
  readonly currentStatus = computed(() => this.parcel()?.statut ?? null);
  readonly terminalStatus = computed(() => ['ECHEC_LIVRAISON', 'RETOURNE', 'ANNULE'].includes(this.currentStatus() ?? ''));
  readonly timeline = computed(() => {
    const history = this.history();
    const progressStatus = [...history].reverse().find((entry) => etapes.includes(entry.statut))?.statut;
    const currentIndex = etapes.indexOf(progressStatus as Statut);
    const rows = etapes.map((statut, index) => ({
      statut,
      history: history.find((entry) => entry.statut === statut),
      completed: index < currentIndex || (this.currentStatus() === 'LIVRE' && statut === 'LIVRE'),
      current: statut === this.currentStatus(),
      future: index > currentIndex,
    }));
    if (this.terminalStatus()) {
      const terminal = history.find((entry) => entry.statut === this.currentStatus());
      if (terminal) rows.push({ statut: terminal.statut, history: terminal, completed: false, current: true, future: false });
    }
    return rows;
  });

  constructor() {
    inject(ActivatedRoute).paramMap.subscribe((params) => {
      const number = params.get('trackingNumber');
      if (number) {
        this.form.controls.trackingNumber.setValue(number);
        this.search(number);
      }
    });
  }

  submit(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const number = this.form.controls.trackingNumber.value.trim().toUpperCase();
    void this.router.navigate(['/suivi', number]);
  }

  normalizeTrackingNumber(event: Event): void {
    const input = event.target;
    if (input instanceof HTMLInputElement) {
      const normalized = input.value.toUpperCase();
      input.value = normalized;
      this.form.controls.trackingNumber.setValue(normalized);
    }
  }

  retry(): void {
    this.searched.set(false);
    this.parcel.set(null);
    this.form.controls.trackingNumber.setValue('');
    void this.router.navigate(['/suivi']);
  }

  labelFor(status: Statut): string { return this.tracking.labelFor(status); }
  isSpecial(status: Statut): boolean { return ['ECHEC_LIVRAISON', 'RETOURNE', 'ANNULE'].includes(status); }

  private search(number: string): void {
    this.loading.set(true);
    this.searched.set(true);
    this.parcel.set(null);
    this.tracking.getByTrackingNumber(number.toUpperCase()).subscribe({
      next: (result) => { this.parcel.set(result); this.loading.set(false); },
      error: () => { this.parcel.set(null); this.loading.set(false); },
    });
  }
}
