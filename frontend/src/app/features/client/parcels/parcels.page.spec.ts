import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { ApiCommande } from '../../../core/models/backend';
import { ClientPortal } from '../../../core/services/client-portal';
import { WorkspaceApi } from '../../../core/services/workspace-api';
import { ConfirmDialog } from '../../../shared/confirm-dialog/confirm-dialog';
import { ClientParcelsPage } from './parcels.page';

describe('ClientParcelsPage', () => {
  let fixture: ComponentFixture<ClientParcelsPage>;
  let order: ApiCommande;

  const mockWorkspaceApi = {
    cancelOrder: vi.fn((id: number) => of({ ...order, id, statut: 'ANNULEE' as const })),
  };
  const mockMatDialog = {
    open: vi.fn(() => ({ afterClosed: () => of(true) })),
  };

  const createOrder = (statut: ApiCommande['statut']): ApiCommande => ({
    id: 42,
    clientId: 7,
    clientNom: 'Client',
    livreurId: 11,
    livreurNom: 'Livreur',
    zoneId: 1,
    zoneNom: 'Casablanca',
    adresseDepart: 'Adresse de collecte',
    adresseArrivee: 'Adresse de livraison',
    description: null,
    trackingNumber: 'TAW-A6C4F36605',
    statut,
    tarif: 25,
    distanceKm: null,
    creeLe: '2026-12-08T10:00:00Z',
    assigneeLe: null,
    demarreeLe: null,
    livreeLe: null,
    annuleeLe: null,
    modePaiement: 'COD',
    statutPaiement: 'IMPAYE',
  });

  beforeEach(async () => {
    order = createOrder('ASSIGNEE');
    vi.clearAllMocks();
    mockMatDialog.open.mockImplementation(() => ({ afterClosed: () => of(true) }));
    await TestBed.configureTestingModule({
      imports: [ClientParcelsPage],
      providers: [
        provideRouter([]),
        {
          provide: ClientPortal,
          useValue: { orders: () => of([order]), toStatut: () => 'EN_ATTENTE' },
        },
        { provide: WorkspaceApi, useValue: mockWorkspaceApi },
        { provide: MatDialog, useValue: mockMatDialog },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ClientParcelsPage);
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('lets a client cancel an assigned order before delivery starts', () => {
    const cancelButton = fixture.nativeElement.querySelector('.cancel-button') as HTMLButtonElement;

    expect(cancelButton).toBeTruthy();
    cancelButton.click();
    fixture.detectChanges();

    expect(mockWorkspaceApi.cancelOrder).toHaveBeenCalledWith(order.id);
    expect(mockMatDialog.open).toHaveBeenCalledWith(
      ConfirmDialog,
      expect.objectContaining({
        data: expect.objectContaining({
          title: 'Annuler cette commande ?',
          cancelLabel: 'Garder ma commande',
          confirmLabel: 'Oui, annuler',
        }),
      }),
    );
    expect(fixture.componentInstance.orders()[0].statut).toBe('ANNULEE');
    expect(fixture.nativeElement.textContent).toContain('a été annulée');
  });

  it('does not cancel when the client keeps the order', () => {
    mockMatDialog.open.mockImplementation(() => ({ afterClosed: () => of(false) }));

    fixture.componentInstance.cancel(order);

    expect(mockWorkspaceApi.cancelOrder).not.toHaveBeenCalled();
    expect(fixture.componentInstance.orders()[0].statut).toBe('ASSIGNEE');
  });

  it('hides cancellation once delivery has started', async () => {
    order = createOrder('EN_COURS');
    fixture.componentInstance.load();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('.cancel-button')).toBeNull();
  });
});
