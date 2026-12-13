import { DatePipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import * as QRCode from 'qrcode';
import { ApiAvis, ApiCommande, ApiTypeIncident } from '../../../core/models/backend';
import { HistoriqueStatut } from '../../../core/models/entities';
import { ClientPortal } from '../../../core/services/client-portal';
import { WorkspaceApi } from '../../../core/services/workspace-api';
import { StatusChip } from '../../../shared/status-chip/status-chip';
import { StatusTimelineComponent } from '../../../shared/components/status-timeline/status-timeline';
import { ConfirmDialog } from '../../../shared/confirm-dialog/confirm-dialog';
import { forkJoin } from 'rxjs';

const incidentTypes: ApiTypeIncident[] = [
  'CLIENT_ABSENT',
  'ADRESSE_INTROUVABLE',
  'COLIS_ENDOMMAGE',
  'REFUS_DU_COLIS',
  'AUTRE',
];

@Component({
  selector: 'app-client-parcel-detail-page',
  standalone: true,
  imports: [DatePipe, DecimalPipe, ReactiveFormsModule, RouterLink, StatusChip, StatusTimelineComponent],
  templateUrl: './parcel-detail.page.html',
  styleUrl: './parcel-detail.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClientParcelDetailPage implements OnDestroy, OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly fb = inject(FormBuilder);
  readonly portal = inject(ClientPortal);
  private readonly api = inject(WorkspaceApi);
  private readonly dialog = inject(MatDialog);

  readonly order = signal<ApiCommande | null>(null);
  readonly history = signal<HistoriqueStatut[]>([]);
  readonly loading = signal(true);
  readonly savingProblem = signal(false);
  readonly review = signal<ApiAvis | null>(null);
  readonly reviewLoading = signal(false);
  readonly savingReview = signal(false);
  readonly reviewError = signal('');
  readonly error = signal('');
  readonly message = signal('');
  readonly cancelling = signal(false);
  readonly confirmingCancellation = signal(false);
  readonly qrDataUrl = signal<string | null>(null);
  readonly qrError = signal('');
  readonly proofLoading = signal(false);
  readonly proofError = signal('');
  readonly proofPhotoUrl = signal('');
  readonly proofSignatureUrl = signal('');
  private qrRequest = 0;
  readonly problemForm = this.fb.nonNullable.group({
    type: this.fb.nonNullable.control<ApiTypeIncident>('AUTRE', Validators.required),
    description: this.fb.nonNullable.control('', [Validators.required, Validators.minLength(10)]),
  });
  readonly incidentTypes = incidentTypes;
  readonly ratings = [1, 2, 3, 4, 5];
  readonly reviewForm = this.fb.nonNullable.group({
    note: this.fb.nonNullable.control(0, [Validators.required, Validators.min(1), Validators.max(5)]),
    commentaire: this.fb.nonNullable.control('', Validators.maxLength(1000)),
  });

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const id = Number(params.get('id'));
      if (!Number.isInteger(id) || id < 1) {
        this.error.set('Cette commande est introuvable.');
        this.loading.set(false);
        return;
      }
      this.load(id);
    });
  }

  ngOnDestroy(): void {
    this.revokeProofUrls();
  }

  load(id: number): void {
    this.loading.set(true);
    this.error.set('');
    this.review.set(null);
    this.reviewError.set('');
    this.portal.order(id).subscribe({
      next: (order) => {
        this.order.set(order);
        this.loading.set(false);
        if (order.trackingNumber) void this.generateTrackingQr(order.trackingNumber);
        if (order.statut === 'LIVREE') {
          this.loadProof(order.id);
          this.loadClientAvis(order.id);
        }
        this.portal.history(order.id).subscribe({
          next: (entries) => this.history.set(this.portal.toHistory(entries)),
          error: () => this.history.set([]),
        });
      },
      error: () => {
        this.error.set('Impossible de trouver cette commande.');
        this.loading.set(false);
      },
    });
  }

  private loadClientAvis(orderId: number): void {
    this.reviewLoading.set(true);
    this.api.clientAvis(orderId).subscribe({
      next: (avis) => {
        this.review.set(avis);
        this.reviewLoading.set(false);
      },
      error: () => {
        this.reviewError.set('Impossible de vérifier si un avis existe déjà.');
        this.reviewLoading.set(false);
      },
    });
  }

  selectRating(note: number): void {
    this.reviewForm.controls.note.setValue(note);
    this.reviewForm.controls.note.markAsTouched();
  }

  submitReview(): void {
    const order = this.order();
    this.reviewForm.markAllAsTouched();
    if (
      !order ||
      order.statut !== 'LIVREE' ||
      this.reviewForm.invalid ||
      this.review() ||
      this.savingReview()
    ) {
      return;
    }

    this.savingReview.set(true);
    this.reviewError.set('');
    const value = this.reviewForm.getRawValue();
    const commentaire = value.commentaire.trim();
    this.api.createAvis(order.id, {
      note: value.note,
      ...(commentaire ? { commentaire } : {}),
    }).subscribe({
      next: (avis) => {
        this.review.set(avis);
        this.reviewForm.reset({ note: 0, commentaire: '' });
        this.message.set('Merci, votre avis sur la livraison a été enregistré.');
        this.savingReview.set(false);
      },
      error: () => {
        this.reviewError.set('Impossible d’enregistrer votre avis. Veuillez réessayer.');
        this.savingReview.set(false);
      },
    });
  }

  private loadProof(orderId: number): void {
    this.proofLoading.set(true);
    this.proofError.set('');
    this.api.clientDeliveryProof(orderId).subscribe({
      next: () => {
        forkJoin({
          photo: this.api.clientDeliveryProofFile(orderId, 'photo'),
          signature: this.api.clientDeliveryProofFile(orderId, 'signature'),
        }).subscribe({
          next: ({ photo, signature }) => {
            this.revokeProofUrls();
            this.proofPhotoUrl.set(URL.createObjectURL(photo));
            this.proofSignatureUrl.set(URL.createObjectURL(signature));
            this.proofLoading.set(false);
          },
          error: () => {
            this.proofError.set('Impossible de charger les fichiers de preuve.');
            this.proofLoading.set(false);
          },
        });
      },
      error: (problem: unknown) => {
        if (problem instanceof HttpErrorResponse && problem.status === 404) {
          this.proofError.set('Aucune preuve de livraison n’est enregistrée pour ce colis.');
        } else {
          this.proofError.set('Impossible de charger la preuve de livraison.');
        }
        this.proofLoading.set(false);
      },
    });
  }

  private revokeProofUrls(): void {
    const photo = this.proofPhotoUrl();
    const signature = this.proofSignatureUrl();
    if (photo) URL.revokeObjectURL(photo);
    if (signature) URL.revokeObjectURL(signature);
    this.proofPhotoUrl.set('');
    this.proofSignatureUrl.set('');
  }

  canCancel(order: ApiCommande): boolean {
    return order.statut === 'CREEE' || order.statut === 'ASSIGNEE';
  }

  cancel(): void {
    const order = this.order();
    if (
      !order ||
      !this.canCancel(order) ||
      this.cancelling() ||
      this.confirmingCancellation()
    ) {
      return;
    }
    this.confirmingCancellation.set(true);
    this.dialog.open(ConfirmDialog, {
      width: '480px',
      maxWidth: 'calc(100vw - 32px)',
      data: {
        title: 'Annuler cette commande ?',
        message: `Souhaitez-vous vraiment annuler la commande #${order.id} ?`,
        note: 'Cette action est définitive. La commande ne pourra plus reprendre son traitement.',
        cancelLabel: 'Garder ma commande',
        confirmLabel: 'Oui, annuler',
      },
    }).afterClosed().subscribe((confirmed) => {
      this.confirmingCancellation.set(false);
      if (confirmed) this.cancelConfirmed(order);
    });
  }

  private cancelConfirmed(order: ApiCommande): void {
    if (!this.canCancel(order) || this.cancelling()) return;
    this.error.set('');
    this.message.set('');
    this.cancelling.set(true);
    this.api.cancelOrder(order.id).subscribe({
      next: (updated) => {
        this.order.set(updated);
        this.message.set('La commande a été annulée.');
        this.cancelling.set(false);
      },
      error: (problem: { error?: { message?: string } }) => {
        this.error.set(problem.error?.message ?? 'Cette commande ne peut pas être annulée.');
        this.cancelling.set(false);
      },
    });
  }

  declareProblem(): void {
    this.problemForm.markAllAsTouched();
    const order = this.order();
    if (!order || this.problemForm.invalid || this.savingProblem()) return;
    this.savingProblem.set(true);
    const value = this.problemForm.getRawValue();
    this.portal.declareProblem(order.id, value.type, value.description).subscribe({
      next: (receipt) => {
        this.message.set(
          `Votre signalement ${receipt.reference} a été enregistré et transmis à l’équipe.`,
        );
        this.problemForm.reset({ type: 'AUTRE', description: '' });
        this.savingProblem.set(false);
      },
      error: () => {
        this.error.set('Impossible de préparer la déclaration.');
        this.savingProblem.set(false);
      },
    });
  }

  typeLabel(type: ApiTypeIncident): string {
    return ({
      CLIENT_ABSENT: 'Destinataire absent',
      ADRESSE_INTROUVABLE: 'Adresse introuvable',
      COLIS_ENDOMMAGE: 'Colis endommagé',
      REFUS_DU_COLIS: 'Refus du colis',
      AUTRE: 'Autre problème',
    })[type];
  }

  private async generateTrackingQr(trackingNumber: string): Promise<void> {
    const request = ++this.qrRequest;
    this.qrDataUrl.set(null);
    this.qrError.set('');
    try {
      const trackingUrl = new URL(
        `/suivi/${encodeURIComponent(trackingNumber)}`,
        window.location.origin,
      ).toString();
      const svg = await QRCode.toString(trackingUrl, {
        errorCorrectionLevel: 'M',
        margin: 2,
        width: 200,
        type: 'svg',
      });
      if (request === this.qrRequest) {
        this.qrDataUrl.set(`data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`);
      }
    } catch {
      if (request === this.qrRequest) {
        this.qrError.set('Le QR code de suivi n’a pas pu être généré.');
      }
    }
  }
}
