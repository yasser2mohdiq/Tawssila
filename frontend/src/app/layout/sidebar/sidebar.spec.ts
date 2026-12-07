import { provideHttpClient } from '@angular/common/http';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { User, UserRole } from '../../core/models/user';
import { Auth } from '../../core/services/auth';
import { SidebarComponent } from './sidebar';

describe('SidebarComponent', () => {
  const userSignal = signal<User | null>({
    id: 1,
    nom: 'Admin Tawssila',
    email: 'admin@tawssila.local',
    role: 'ADMIN',
  });

  let fixture: ComponentFixture<SidebarComponent>;

  beforeEach(async () => {
    userSignal.set({
      id: 1,
      nom: 'Admin Tawssila',
      email: 'admin@tawssila.local',
      role: 'ADMIN',
    });

    await TestBed.configureTestingModule({
      imports: [SidebarComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        {
          provide: Auth,
          useValue: {
            user: userSignal.asReadonly(),
            redirectForRole: (role: UserRole) =>
              role === 'LIVREUR'
                ? '/driver/my-tours'
                : role === 'CLIENT'
                  ? '/client/orders'
                  : '/dashboard',
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(SidebarComponent);
    fixture.detectChanges();
  });

  it('should show Zones, Utilisateurs and Véhicules for ADMIN', () => {
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Dashboard');
    expect(text).toContain('Zones');
    expect(text).toContain('Utilisateurs');
    expect(text).toContain('Véhicules');
  });

  it('should hide ADMIN-only items for DISPATCHER', () => {
    userSignal.set({
      id: 2,
      nom: 'Dispatch Tawssila',
      email: 'dispatcher@tawssila.local',
      role: 'DISPATCHER',
    });
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Dashboard');
    expect(text).toContain('Tournées');
    expect(text).not.toContain('Zones');
    expect(text).not.toContain('Utilisateurs');
    expect(text).not.toContain('Véhicules');
  });

  it('should show only Livreur items for LIVREUR', () => {
    userSignal.set({
      id: 3,
      nom: 'Livreur Tawssila',
      email: 'livreur@tawssila.local',
      role: 'LIVREUR',
    });
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Mes tournées');
    expect(text).toContain('Mes statistiques');
    expect(text).toContain('Mes documents');
    expect(text).not.toContain('Utilisateurs');
    expect(text).not.toContain('Mes commandes');
  });

  it('should show only Client items for CLIENT', () => {
    userSignal.set({
      id: 4,
      nom: 'Client Tawssila',
      email: 'client@tawssila.local',
      role: 'CLIENT',
    });
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Mes commandes');
    expect(text).toContain('Mes adresses');
    expect(text).not.toContain('Dashboard');
    expect(text).not.toContain('Mes tournées');
  });
});
