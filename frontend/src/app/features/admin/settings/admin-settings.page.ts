import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { ApiPlatformSettings, ApiZone } from '../../../core/models/backend';
import { Auth } from '../../../core/services/auth';
import { WorkspaceApi } from '../../../core/services/workspace-api';

@Component({
  selector: 'app-admin-settings-page',
  standalone: true,
  imports: [DecimalPipe, MatIconModule, ReactiveFormsModule, RouterLink],
  templateUrl: './admin-settings.page.html',
  styleUrl: './admin-settings.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminSettingsPage implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(WorkspaceApi);
  readonly auth = inject(Auth);

  readonly loading = signal(true);
  readonly settingsSaving = signal(false);
  readonly passwordSaving = signal(false);
  readonly zones = signal<ApiZone[]>([]);
  readonly error = signal('');
  readonly zoneError = signal('');
  readonly message = signal('');
  readonly passwordError = signal('');
  readonly passwordMessage = signal('');

  readonly settingsForm = this.fb.nonNullable.group({
    platformName: this.fb.nonNullable.control('Tawssila', Validators.required),
    hubVille: this.fb.nonNullable.control('Casablanca', Validators.required),
    supportEmail: this.fb.nonNullable.control('', Validators.email),
    supportTelephone: this.fb.nonNullable.control(''),
    inAppNotificationsEnabled: this.fb.nonNullable.control(true),
    legalName: this.fb.nonNullable.control(''),
    legalAddress: this.fb.nonNullable.control(''),
    ice: this.fb.nonNullable.control(''),
    taxIdentifier: this.fb.nonNullable.control(''),
    tradeRegister: this.fb.nonNullable.control(''),
    vatIdentifier: this.fb.nonNullable.control(''),
  });

  readonly passwordForm = this.fb.nonNullable.group({
    currentPassword: this.fb.nonNullable.control('', Validators.required),
    newPassword: this.fb.nonNullable.control('', [
      Validators.required,
      Validators.minLength(8),
      Validators.maxLength(72),
    ]),
    confirmation: this.fb.nonNullable.control('', Validators.required),
  });

  ngOnInit(): void {
    this.load();
    this.api.zones().subscribe({
      next: (zones) => this.zones.set(zones),
      error: () => this.zoneError.set('Impossible de charger les zones tarifaires.'),
    });
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.api.adminSettings().subscribe({
      next: (settings) => {
        this.settingsForm.patchValue({
          platformName: settings.platformName,
          hubVille: settings.hubVille || 'Casablanca',
          supportEmail: settings.supportEmail ?? '',
          supportTelephone: settings.supportTelephone ?? '',
          inAppNotificationsEnabled: settings.inAppNotificationsEnabled,
          legalName: settings.legalName ?? '',
          legalAddress: settings.legalAddress ?? '',
          ice: settings.ice ?? '',
          taxIdentifier: settings.taxIdentifier ?? '',
          tradeRegister: settings.tradeRegister ?? '',
          vatIdentifier: settings.vatIdentifier ?? '',
        });
        this.loading.set(false);
      },
      error: (problem: { error?: { message?: string } }) => {
        this.error.set(problem.error?.message ?? 'Impossible de charger les paramètres.');
        this.loading.set(false);
      },
    });
  }

  saveSettings(): void {
    const currentValue = this.settingsForm.getRawValue();
    this.settingsForm.patchValue({
      supportEmail: currentValue.supportEmail.trim(),
      supportTelephone: currentValue.supportTelephone.trim(),
    });
    this.settingsForm.markAllAsTouched();
    if (this.settingsForm.invalid || this.settingsSaving()) return;

    this.settingsSaving.set(true);
    this.error.set('');
    this.message.set('');
    const value = this.settingsForm.getRawValue();
    const settings: ApiPlatformSettings = {
      ...value,
      hubVille: value.hubVille.trim() || 'Casablanca',
      supportEmail: value.supportEmail.trim() || null,
      supportTelephone: value.supportTelephone.trim() || null,
      legalName: value.legalName.trim() || null,
      legalAddress: value.legalAddress.trim() || null,
      ice: value.ice.trim() || null,
      taxIdentifier: value.taxIdentifier.trim() || null,
      tradeRegister: value.tradeRegister.trim() || null,
      vatIdentifier: value.vatIdentifier.trim() || null,
    };
    this.api.updateAdminSettings(settings).subscribe({
      next: (updated) => {
        this.settingsForm.patchValue({
          platformName: updated.platformName,
          hubVille: updated.hubVille || 'Casablanca',
          supportEmail: updated.supportEmail ?? '',
          supportTelephone: updated.supportTelephone ?? '',
          inAppNotificationsEnabled: updated.inAppNotificationsEnabled,
          legalName: updated.legalName ?? '',
          legalAddress: updated.legalAddress ?? '',
          ice: updated.ice ?? '',
          taxIdentifier: updated.taxIdentifier ?? '',
          tradeRegister: updated.tradeRegister ?? '',
          vatIdentifier: updated.vatIdentifier ?? '',
        });
        this.message.set('Les paramètres ont été enregistrés.');
        this.settingsSaving.set(false);
      },
      error: (problem: { error?: { message?: string } }) => {
        this.error.set(problem.error?.message ?? 'Impossible d’enregistrer les paramètres.');
        this.settingsSaving.set(false);
      },
    });
  }

  changePassword(): void {
    this.passwordForm.markAllAsTouched();
    this.passwordError.set('');
    this.passwordMessage.set('');
    if (this.passwordForm.invalid || this.passwordSaving()) return;

    const value = this.passwordForm.getRawValue();
    if (value.newPassword !== value.confirmation) {
      this.passwordError.set('La confirmation ne correspond pas au nouveau mot de passe.');
      return;
    }

    this.passwordSaving.set(true);
    this.auth.changePassword(value.currentPassword, value.newPassword).subscribe({
      next: () => {
        this.passwordForm.reset({
          currentPassword: '',
          newPassword: '',
          confirmation: '',
        });
        this.passwordMessage.set(
          'Mot de passe modifié. Utilisez-le lors de votre prochaine connexion.',
        );
        this.passwordSaving.set(false);
      },
      error: (problem: { error?: { message?: string } }) => {
        this.passwordError.set(problem.error?.message ?? 'Impossible de modifier le mot de passe.');
        this.passwordSaving.set(false);
      },
    });
  }
}
