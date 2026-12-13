import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, vi } from 'vitest';
import { ApiAvis, ApiCommande } from '../../../core/models/backend';
import { ClientPortal } from '../../../core/services/client-portal';
import { WorkspaceApi } from '../../../core/services/workspace-api';
import { ConfirmDialog } from '../../../shared/confirm-dialog/confirm-dialog';
import { ClientParcelDetailPage } from './parcel-detail.page';

describe('ClientParcelDetailPage', () => {
  let component: ClientParcelDetailPage;
  let fixture: ComponentFixture<ClientParcelDetailPage>;
  let currentOrder: ApiCommande;

  const savedReview: ApiAvis = {
    id: 1,
    commandeId: 42,
    clientNom: 'Client',
    note: 5,
    commentaire: 'Livraison parfaite',
    createdAt: '2026-12-08T10:00:00Z',
  };
  const mockWorkspaceApi = {
    clientAvis: vi.fn(() => of(null)),
    clientDeliveryProof: vi.fn(() => of({ commandeId: 42, uploadedAt: '2026-12-08T10:00:00Z' })),
    clientDeliveryProofFile: vi.fn(() => of(new Blob())),
    createAvis: vi.fn(() => of(savedReview)),
    cancelOrder: vi.fn((id: number) => of({ ...order, id, statut: 'ANNULEE' as const })),
  };
  const mockMatDialog = {
    open: vi.fn(() => ({ afterClosed: () => of(true) })),
  };

  const order: ApiCommande = {
    id: 42,
    clientId: 7,
    clientNom: 'Client',
    livreurId: null,
    livreurNom: null,
    zoneId: 1,
    zoneNom: 'Casablanca',
    adresseDepart: 'Adresse de collecte',
    adresseArrivee: 'Adresse de livraison',
    description: null,
    trackingNumber: 'TAW-A6C4F36605',
    statut: 'CREEE',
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

  afterEach(() => vi.restoreAllMocks());

  beforeEach(async () => {
    currentOrder = order;
    vi.clearAllMocks();
    mockMatDialog.open.mockImplementation(() => ({ afterClosed: () => of(true) }));
    const routeParams = convertToParamMap({ id: String(order.id) });
    await TestBed.configureTestingModule({
      imports: [ClientParcelDetailPage],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { paramMap: of(routeParams), snapshot: { paramMap: routeParams } },
        },
        {
          provide: ClientPortal,
          useValue: {
            order: () => of(currentOrder),
            history: () => of([]),
            toHistory: () => [],
            toStatut: () => 'EN_ATTENTE',
          },
        },
        { provide: WorkspaceApi, useValue: mockWorkspaceApi },
        { provide: MatDialog, useValue: mockMatDialog },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ClientParcelDetailPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('creates a downloadable QR code for the public tracking page', async () => {
    await new Promise((resolve) => setTimeout(resolve, 20));
    fixture.detectChanges();

    expect(component.qrDataUrl()).toMatch(/^data:image\/svg\+xml;charset=UTF-8,/);
    expect(fixture.nativeElement.textContent).toContain('Votre QR code de suivi');
  });

  it('lets a client submit a review after the parcel is delivered', async () => {
    currentOrder = { ...order, statut: 'LIVREE' };
    component.load(order.id);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(mockWorkspaceApi.clientAvis).toHaveBeenCalledWith(order.id);
    expect(fixture.nativeElement.textContent).toContain('Votre avis sur la livraison');

    component.selectRating(5);
    component.reviewForm.controls.commentaire.setValue('Livraison parfaite');
    component.submitReview();
    fixture.detectChanges();

    expect(mockWorkspaceApi.createAvis).toHaveBeenCalledWith(order.id, {
      note: 5,
      commentaire: 'Livraison parfaite',
    });
    expect(component.review()).toEqual(savedReview);
    expect(fixture.nativeElement.textContent).toContain('Merci pour votre retour.');
  });

  it('lets a client cancel an assigned order before delivery starts', () => {
    currentOrder = { ...order, statut: 'ASSIGNEE' };
    component.load(order.id);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Annuler cette commande');

    component.cancel();
    fixture.detectChanges();

    expect(mockMatDialog.open).toHaveBeenCalledWith(
      ConfirmDialog,
      expect.objectContaining({
        data: expect.objectContaining({
          title: 'Annuler cette commande ?',
          confirmLabel: 'Oui, annuler',
        }),
      }),
    );
    expect(mockWorkspaceApi.cancelOrder).toHaveBeenCalledWith(order.id);
    expect(component.order()?.statut).toBe('ANNULEE');
  });

  it('does not offer cancellation after delivery has started', () => {
    currentOrder = { ...order, statut: 'EN_COURS' };
    component.load(order.id);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).not.toContain('Annuler cette commande');
  });
});
