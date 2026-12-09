import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { ApiCommande } from '../../../core/models/backend';
import { WorkspaceApi } from '../../../core/services/workspace-api';
import { ConfirmationPage } from './confirmation';

describe('ConfirmationPage', () => {
  let component: ConfirmationPage;
  let fixture: ComponentFixture<ConfirmationPage>;

  const order: ApiCommande = {
    id: 17,
    clientId: 3,
    clientNom: 'Client',
    livreurId: 8,
    livreurNom: 'Livreur',
    zoneId: 1,
    zoneNom: 'Casablanca',
    adresseDepart: 'Adresse de collecte',
    adresseArrivee: 'Adresse de livraison',
    description: null,
    trackingNumber: 'TWS-2026-000017',
    statut: 'ASSIGNEE',
    tarif: 25,
    distanceKm: null,
    creeLe: '2026-12-08T10:00:00Z',
    assigneeLe: null,
    demarreeLe: null,
    livreeLe: null,
    annuleeLe: null,
    modePaiement: 'COD',
    statutPaiement: 'IMPAYE',
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ConfirmationPage],
      providers: [
        provideRouter([]),
        { provide: WorkspaceApi, useValue: { driverOrders: () => of([order]) } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ConfirmationPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('finds an order from a scanned tracking URL', () => {
    component.trackingInput.set('https://tawssila.example/suivi/TWS-2026-000017');
    component.findOrder();

    expect(component.selected()?.id).toBe(order.id);
    expect(component.error()).toBe('');
  });
});
