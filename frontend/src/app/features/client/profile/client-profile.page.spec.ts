import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { Auth } from '../../../core/services/auth';
import { ClientProfilePage } from './client-profile.page';

describe('ClientProfilePage', () => {
  let fixture: ComponentFixture<ClientProfilePage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ClientProfilePage],
      providers: [
        provideRouter([]),
        {
          provide: Auth,
          useValue: {
            user: () => ({
              id: 21,
              nom: 'Sara Client',
              email: 'sara@example.test',
              role: 'CLIENT',
            }),
            me: () =>
              of({
                id: 21,
                nom: 'Sara Client',
                email: 'sara@example.test',
                telephone: '0612345678',
                role: 'CLIENT',
                actif: true,
                emailVerifie: true,
              }),
            logout: () => undefined,
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ClientProfilePage);
    fixture.detectChanges();
  });

  it('shows the signed-in client profile', () => {
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Sara Client');
    expect(text).toContain('sara@example.test');
    expect(text).toContain('Informations personnelles');
  });
});
