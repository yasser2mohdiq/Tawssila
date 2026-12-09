import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { ApiTournee } from '../../../core/models/backend';
import { CourierLocation } from '../../../core/services/courier-location';
import { WorkspaceApi } from '../../../core/services/workspace-api';
import { TourneeJourPage } from './tournee-jour';

describe('TourneeJourPage', () => {
  let fixture: ComponentFixture<TourneeJourPage>;
  let dbAvailability: boolean;

  const tour: ApiTournee = {
    id: 2,
    livreurId: 8,
    livreurNom: 'Livreur test',
    date: '2026-12-09',
    statut: 'PLANIFIEE',
    commandeIds: [],
  };
  const api = {
    driverAvailability: vi.fn(() => of({ disponible: dbAvailability })),
    updateDriverAvailability: vi.fn((disponible: boolean) => {
      dbAvailability = disponible;
      return of({ disponible: dbAvailability });
    }),
    todayTour: vi.fn(() => of(tour)),
    driverOrders: vi.fn(() => of([])),
    tourAction: vi.fn(() => of(tour)),
  };

  beforeEach(async () => {
    dbAvailability = true;
    vi.clearAllMocks();
    await TestBed.configureTestingModule({
      imports: [TourneeJourPage],
      providers: [
        { provide: WorkspaceApi, useValue: api },
        {
          provide: CourierLocation,
          useValue: { sharing: signal(false), error: signal(''), start: vi.fn(), stop: vi.fn() },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(TourneeJourPage);
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('loads availability from the API and keeps changes after reloading the tour', () => {
    const component = fixture.componentInstance;
    expect(component.available()).toBe(true);

    component.toggleAvailability();

    expect(api.updateDriverAvailability).toHaveBeenCalledWith(false);
    expect(component.available()).toBe(false);

    component.load();

    expect(component.available()).toBe(false);
  });
});
