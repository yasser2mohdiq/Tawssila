import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom, of } from 'rxjs';
import { StatutTournee } from '../models/dashboard.model';
import { DashboardService } from './dashboard.service';
import { WorkspaceApi } from './workspace-api';

describe('DashboardService', () => {
  let service: DashboardService;

  const mockWorkspaceApi = {
    allOrders: () =>
      of([
        {
          id: 10,
          clientId: 1,
          clientNom: 'Yassine Client',
          livreurId: 7,
          livreurNom: 'Hassan Livreur',
          zoneId: 1,
          zoneNom: 'Centre-ville',
          adresseDepart: '12 Rue Hassan II',
          adresseArrivee: 'Marché Central',
          description: 'Colis',
          trackingNumber: 'TWS-2026-010',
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
        {
          id: 11,
          clientId: 2,
          clientNom: 'Sara Benali',
          livreurId: 8,
          livreurNom: 'Fatima Coureuse',
          zoneId: 2,
          zoneNom: 'Périphérie',
          adresseDepart: 'Bd Zerktouni',
          adresseArrivee: 'Anfa',
          description: 'Documents',
          trackingNumber: 'TWS-2026-011',
          statut: 'LIVREE',
          tarif: 40,
          distanceKm: null,
          creeLe: new Date().toISOString(),
          assigneeLe: new Date().toISOString(),
          demarreeLe: new Date().toISOString(),
          livreeLe: new Date().toISOString(),
          annuleeLe: null,
          modePaiement: 'COD',
          statutPaiement: 'PAYE',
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
        {
          id: 8,
          nom: 'Fatima Coureuse',
          email: 'fatima@tawssila.local',
          telephone: '0666666666',
          cin: 'CD789',
          disponible: true,
          actif: true,
          zoneId: 2,
          zoneNom: 'Périphérie',
          vehiculeId: 2,
          vehiculeMatricule: '67890-B-2',
          vehiculeType: 'MOTO',
        },
      ]),
    tours: () =>
      of([
        {
          id: 14,
          livreurId: 7,
          livreurNom: 'Hassan Livreur',
          date: new Date().toISOString().slice(0, 10),
          statut: 'EN_COURS',
          commandeIds: [10],
        },
      ]),
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), { provide: WorkspaceApi, useValue: mockWorkspaceApi }],
    });
    service = TestBed.inject(DashboardService);
  });

  it('should compute real KPI stats from backend data', async () => {
    const stats = await firstValueFrom(service.getStats());
    expect(stats.totalColis).toBe(2);
    expect(stats.totalLivreurs).toBe(2);
    expect(stats.livreursDisponibles).toBe(1);
    expect(stats.tauxLivraison).toBe(50);
    expect(stats.periodeTaux).toBe('dernières 30 jours');
  });

  it('should build tournees from backend tours and orders', async () => {
    const tournees = await firstValueFrom(service.getActiveTournees());
    expect(tournees.length).toBe(1);
    expect(tournees[0].code).toBe('TRN-14');
    expect(tournees[0].livreur.nom).toBe('Hassan Livreur');
  });

  it('should filter tournees by code, driver name, or zone', async () => {
    const tournees = await firstValueFrom(service.getActiveTournees());
    expect(service.filterTournees(tournees, 'TRN-14').length).toBe(1);
    expect(service.filterTournees(tournees, 'hassan').length).toBe(1);
    expect(service.filterTournees(tournees, 'introuvable').length).toBe(0);
  });

  it('should map French status labels and colors', () => {
    expect(service.getStatusLabel(StatutTournee.EN_COURS_DE_LIVRAISON)).toBe(
      'En cours de livraison',
    );
    expect(service.getStatusLabel(StatutTournee.ACTIVE)).toBe('Active');
    expect(service.getStatusLabel(StatutTournee.EN_ATTENTE)).toBe('En attente');
    expect(service.getStatusColor(StatutTournee.ACTIVE)).toBe('#16A34A');
  });
});
