import { provideHttpClient } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { StatutTournee } from '../../core/models/dashboard.model';
import { DashboardService } from '../../core/services/dashboard.service';
import { WorkspaceApi } from '../../core/services/workspace-api';
import { DashboardPage } from './dashboard.page';

describe('DashboardPage', () => {
  let fixture: ComponentFixture<DashboardPage>;
  let service: DashboardService;

  const mockWorkspaceApi = {
    allOrders: () =>
      of([
        {
          id: 1,
          clientId: 1,
          clientNom: 'Yassine Client',
          livreurId: 7,
          livreurNom: 'Hassan Livreur',
          zoneId: 1,
          zoneNom: 'Centre-ville',
          adresseDepart: 'Rue Hassan II',
          adresseArrivee: 'Marché Central',
          description: 'Colis',
          trackingNumber: 'TWS-001',
          statut: 'EN_COURS',
          tarif: 25,
          distanceKm: null,
          creeLe: new Date().toISOString(),
          assigneeLe: new Date().toISOString(),
          demarreeLe: new Date().toISOString(),
          livreeLe: null,
          annuleeLe: null,
          modePaiement: 'COD',
          statutPaiement: 'IMPAYE',
        },
      ]),
    couriers: () =>
      of([
        {
          id: 7,
          nom: 'Hassan Livreur',
          email: 'livreur@tawssila.local',
          telephone: '0655555555',
          cin: 'AB123',
          disponible: false,
          actif: true,
          zoneId: 1,
          zoneNom: 'Centre-ville',
          vehiculeId: 1,
          vehiculeMatricule: '12345-A-1',
          vehiculeType: 'MOTO',
        },
      ]),
    tours: () => of([]),
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DashboardPage],
      providers: [provideHttpClient(), { provide: WorkspaceApi, useValue: mockWorkspaceApi }],
    }).compileComponents();

    service = TestBed.inject(DashboardService);
    service.setSearchQuery('');
    service.selectTournee(null);

    fixture = TestBed.createComponent(DashboardPage);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('should render 4 real KPI cards and live tournee cards', () => {
    const el = fixture.nativeElement as HTMLElement;
    const kpiCards = el.querySelectorAll('app-kpi-card');
    const tourneeCards = el.querySelectorAll('app-tournee-card');

    expect(kpiCards.length).toBe(4);
    expect(tourneeCards.length).toBe(1);
    expect(el.textContent).toContain('Tournées en cours');
    expect(el.textContent).toContain('Hassan Livreur');
    expect(service.getStatusLabel(StatutTournee.EN_COURS_DE_LIVRAISON)).toBe('En cours de livraison');
  });

  it('should show map placeholder when search yields no tournees', () => {
    service.setSearchQuery('aucun-resultat-xyz');
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('app-tournee-card').length).toBe(0);
    expect(el.textContent).toContain('Carte interactive – Suivi des livreurs');
  });
});
