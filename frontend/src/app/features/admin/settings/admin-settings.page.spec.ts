import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { Auth } from '../../../core/services/auth';
import { WorkspaceApi } from '../../../core/services/workspace-api';
import { AdminSettingsPage } from './admin-settings.page';

describe('AdminSettingsPage', () => {
  let fixture: ComponentFixture<AdminSettingsPage>;
  let updatedSettings: unknown;
  let passwordChangeCount: number;

  beforeEach(async () => {
    updatedSettings = null;
    passwordChangeCount = 0;
    await TestBed.configureTestingModule({
      imports: [AdminSettingsPage],
      providers: [
        provideRouter([]),
        {
          provide: WorkspaceApi,
          useValue: {
            zones: () => of([{ id: 1, nom: 'Centre', tarifBase: 25, prixParKm: 3 }]),
            adminSettings: () =>
              of({
                platformName: 'Tawssila',
                hubVille: 'Casablanca',
                supportEmail: null,
                supportTelephone: null,
                inAppNotificationsEnabled: true,
                legalName: null,
                legalAddress: null,
                ice: null,
                taxIdentifier: null,
                tradeRegister: null,
                vatIdentifier: null,
              }),
            updateAdminSettings: (value: unknown) => {
              updatedSettings = value;
              return of(value);
            },
          },
        },
        {
          provide: Auth,
          useValue: {
            user: () => ({ email: 'admin@example.test' }),
            changePassword: () => {
              passwordChangeCount += 1;
              return of(void 0);
            },
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AdminSettingsPage);
    fixture.detectChanges();
  });

  it('loads settings and persists normalized optional contact fields', () => {
    const component = fixture.componentInstance;
    component.settingsForm.patchValue({
      platformName: 'Tawssila',
      supportEmail: '   ',
      supportTelephone: '  ',
      inAppNotificationsEnabled: false,
    });

    component.saveSettings();

    expect(updatedSettings).toEqual({
      platformName: 'Tawssila',
      hubVille: 'Casablanca',
      supportEmail: null,
      supportTelephone: null,
      inAppNotificationsEnabled: false,
      legalName: null,
      legalAddress: null,
      ice: null,
      taxIdentifier: null,
      tradeRegister: null,
      vatIdentifier: null,
    });
    expect(fixture.nativeElement.textContent).toContain('Gérer les zones et les tarifs');
  });

  it('rejects a password change when the confirmation differs', () => {
    const component = fixture.componentInstance;
    component.passwordForm.setValue({
      currentPassword: 'old-password',
      newPassword: 'new-password',
      confirmation: 'different-password',
    });

    component.changePassword();

    expect(passwordChangeCount).toBe(0);
    expect(component.passwordError()).toContain('confirmation ne correspond pas');
  });
});
