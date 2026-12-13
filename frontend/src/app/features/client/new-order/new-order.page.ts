import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import * as QRCode from 'qrcode';
import { ApiAdresse, ApiCommande, ApiModePaiement, ApiZone } from '../../../core/models/backend';
import { Auth } from '../../../core/services/auth';
import { WorkspaceApi } from '../../../core/services/workspace-api';

@Component({
  selector: 'app-client-new-order-page',
  standalone: true,
  imports: [DecimalPipe, ReactiveFormsModule, RouterLink],
  templateUrl: './new-order.page.html',
  styleUrl: './new-order.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClientNewOrderPage implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(WorkspaceApi);
  readonly auth = inject(Auth);

  readonly zones = signal<ApiZone[]>([]);
  readonly addresses = signal<ApiAdresse[]>([]);
  readonly step = signal(0);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly qrDataUrl = signal<string | null>(null);
  readonly qrError = signal('');
  readonly createdOrder = signal<ApiCommande | null>(null);
  readonly form = this.fb.group({
    zoneId: this.fb.nonNullable.control(0, [Validators.required, Validators.min(1)]),
    adresseDepart: this.fb.nonNullable.control('', Validators.required),
    destinataireNom: this.fb.nonNullable.control('', [
      Validators.required,
      Validators.minLength(2),
    ]),
    destinataireTelephone: this.fb.nonNullable.control('', [
      Validators.required,
      Validators.pattern(/^[+\d\s()-]{8,}$/),
    ]),
    adresseArrivee: this.fb.nonNullable.control('', Validators.required),
    description: this.fb.nonNullable.control(''),
    typeColis: this.fb.nonNullable.control('STANDARD', Validators.required),
    poids: this.fb.nonNullable.control(1, [Validators.required, Validators.min(0.01)]),
    dimensions: this.fb.nonNullable.control('', Validators.required),
    modePaiement: this.fb.nonNullable.control<ApiModePaiement>('COD'),
    distanceKm: this.fb.control<number | null>(null, Validators.min(0)),
  });

  ngOnInit(): void {
    this.api.zones().subscribe({
      next: (zones) => this.zones.set(zones),
      error: () => this.error.set('Impossible de charger les zones tarifaires.'),
    });
    this.api.adresses().subscribe({
      next: (addresses) => this.addresses.set(addresses),
      error: () => this.addresses.set([]),
    });
  }

  next(): void {
    this.error.set('');
    const controlsByStep = [
      ['adresseDepart'],
      ['destinataireNom', 'destinataireTelephone', 'adresseArrivee', 'zoneId'],
      ['typeColis', 'poids', 'dimensions'],
    ] as const;
    const controls = controlsByStep[this.step()];
    if (controls) {
      controls.forEach((name) => this.form.controls[name].markAsTouched());
      if (controls.some((name) => this.form.controls[name].invalid)) return;
    }
    if (this.step() < 3) this.step.update((current) => current + 1);
  }

  previous(): void {
    if (this.step() > 0) this.step.update((current) => current - 1);
  }

  applyAddress(field: 'adresseDepart' | 'adresseArrivee', event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLSelectElement)) return;
    const address = this.addresses().find((item) => item.id === Number(target.value));
    if (address) {
      this.form.controls[field].setValue(
        `${address.rue}, ${address.ville}${address.codePostal ? ` ${address.codePostal}` : ''}`,
      );
    }
  }

  submit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.loading()) return;
    this.loading.set(true);
    this.error.set('');
    const value = this.form.getRawValue();
    const packageDescription = [
      `Destinataire : ${value.destinataireNom}`,
      `Téléphone : ${value.destinataireTelephone}`,
      `Type : ${value.typeColis}`,
      `Poids : ${value.poids} kg`,
      `Dimensions : ${value.dimensions}`,
      value.description.trim(),
    ]
      .filter(Boolean)
      .join(' · ');
    this.api
      .createOrder({
        zoneId: value.zoneId,
        adresseDepart: value.adresseDepart.trim(),
        adresseArrivee: value.adresseArrivee.trim(),
        description: packageDescription,
        modePaiement: value.modePaiement,
        distanceKm: value.distanceKm,
        poids: value.poids,
      })
      .subscribe({
        next: (order) => {
          this.createdOrder.set(order);
          this.loading.set(false);
          if (order.trackingNumber) {
            QRCode.toDataURL(order.trackingNumber, { errorCorrectionLevel: 'M', margin: 2 })
              .then((dataUrl) => this.qrDataUrl.set(dataUrl))
              .catch(() => this.qrError.set('Le QR code n’a pas pu être généré.'));
          }
        },
        error: (problem: { error?: { message?: string } }) => {
          this.error.set(problem.error?.message ?? 'La création du colis a échoué. Réessayez.');
          this.loading.set(false);
        },
      });
  }

  selectedZone(): ApiZone | undefined {
    return this.zones().find((zone) => zone.id === this.form.controls.zoneId.value);
  }

  estimatedPrice(): number {
    const zone = this.selectedZone();
    const distance = this.form.controls.distanceKm.value ?? 0;
    const billedExtraKg = Math.ceil(Math.max(0, this.form.controls.poids.value - 5));
    const distanceCharge = zone?.niveauDistance ? 0 : distance * (zone?.prixParKm ?? 0);
    return zone ? zone.tarifBase + distanceCharge + billedExtraKg * 5 : 0;
  }

  weightSurcharge(): number {
    return Math.ceil(Math.max(0, this.form.controls.poids.value - 5)) * 5;
  }
}
