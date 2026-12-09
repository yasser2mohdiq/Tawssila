import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  OnDestroy,
  OnInit,
  signal,
  ViewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { BrowserQRCodeReader, IScannerControls } from '@zxing/browser';
import {
  ChecksumException,
  Exception,
  FormatException,
  NotFoundException,
} from '@zxing/library';
import { ApiCommande } from '../../../core/models/backend';
import { WorkspaceApi } from '../../../core/services/workspace-api';
import { of, switchMap } from 'rxjs';

@Component({
  selector: 'app-livreur-confirmation',
  standalone: true,
  imports: [FormsModule, MatIconModule],
  templateUrl: './confirmation.html',
  styleUrl: './confirmation.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmationPage implements OnDestroy, OnInit {
  private readonly api = inject(WorkspaceApi);
  private readonly route = inject(ActivatedRoute);
  private readonly codeReader = new BrowserQRCodeReader();
  private scannerControls: IScannerControls | null = null;
  private scannerSession = 0;
  @ViewChild('scannerVideo') private scannerVideo?: ElementRef<HTMLVideoElement>;

  readonly orders = signal<ApiCommande[]>([]);
  readonly selected = signal<ApiCommande | null>(null);
  readonly trackingInput = signal('');
  readonly isScanning = signal(false);
  readonly photoPreview = signal('');
  readonly photoFile = signal<File | null>(null);
  readonly hasSignature = signal(false);
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly message = signal('');
  private drawing = false;
  private lastX = 0;
  private lastY = 0;

  ngOnInit(): void {
    const queryId = Number(
      this.route.snapshot.paramMap.get('id') ??
        this.route.snapshot.queryParamMap.get('commande'),
    );
    this.api.driverOrders().subscribe({
      next: (orders) => {
        this.orders.set(orders);
        const order = orders.find((row) => row.id === queryId);
        if (order) {
          this.selected.set(order);
          this.trackingInput.set(order.trackingNumber ?? String(order.id));
        }
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Impossible de charger vos colis.');
        this.loading.set(false);
      },
    });
  }

  ngOnDestroy(): void {
    this.stopScanner();
    const preview = this.photoPreview();
    if (preview) URL.revokeObjectURL(preview);
  }

  findOrder(): void {
    const value = this.normalizedTrackingValue(this.trackingInput());
    const order = this.orders().find(
      (row) => String(row.id) === value || (row.trackingNumber ?? '').toLowerCase() === value,
    );
    this.selected.set(order ?? null);
    this.error.set(order ? '' : 'Aucun colis correspondant dans vos commandes.');
    this.message.set('');
  }

  async startScanner(): Promise<void> {
    const video = this.scannerVideo?.nativeElement;
    if (!video) {
      this.error.set('Impossible d’afficher le scanner. Rechargez la page et réessayez.');
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      this.error.set('La caméra nécessite un navigateur compatible et une connexion sécurisée.');
      return;
    }

    this.error.set('');
    this.message.set('');
    this.isScanning.set(true);
    const session = ++this.scannerSession;
    try {
      const controls = await this.codeReader.decodeFromConstraints(
        { audio: false, video: { facingMode: { ideal: 'environment' } } },
        video,
        (result, scanError, controls) => {
          if (result) {
            controls.stop();
            this.scannerSession++;
            this.scannerControls = null;
            this.isScanning.set(false);
            this.trackingInput.set(result.getText());
            this.findOrder();
            return;
          }
          if (scanError && !this.isExpectedScanMiss(scanError)) {
            controls.stop();
            this.scannerSession++;
            this.error.set('La lecture du QR code a échoué. Vérifiez la caméra et réessayez.');
            this.scannerControls = null;
            this.isScanning.set(false);
          }
        },
      );
      if (session !== this.scannerSession) {
        controls.stop();
        return;
      }
      this.scannerControls = controls;
    } catch (error: unknown) {
      if (session !== this.scannerSession) return;
      this.scannerSession++;
      this.isScanning.set(false);
      this.error.set(this.cameraErrorMessage(error));
    }
  }

  stopScanner(): void {
    this.scannerSession++;
    this.scannerControls?.stop();
    this.scannerControls = null;
    this.isScanning.set(false);
  }

  onPhotoSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      const previous = this.photoPreview();
      if (previous) URL.revokeObjectURL(previous);
      this.photoPreview.set('');
      this.photoFile.set(null);
      this.error.set('Choisissez une image PNG ou JPEG de 5 Mo maximum.');
      input.value = '';
      return;
    }
    const previous = this.photoPreview();
    if (previous) URL.revokeObjectURL(previous);
    this.photoPreview.set(URL.createObjectURL(file));
    this.photoFile.set(file);
    this.error.set('');
  }

  startDrawing(event: PointerEvent): void {
    const canvas = event.currentTarget as HTMLCanvasElement;
    const point = this.point(canvas, event);
    this.lastX = point.x;
    this.lastY = point.y;
    this.drawing = true;
    canvas.setPointerCapture(event.pointerId);
  }

  draw(event: PointerEvent): void {
    if (!this.drawing) return;
    const canvas = event.currentTarget as HTMLCanvasElement;
    const point = this.point(canvas, event);
    const context = canvas.getContext('2d');
    if (!context) return;
    context.strokeStyle = '#172033';
    context.lineWidth = 2.5;
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(this.lastX, this.lastY);
    context.lineTo(point.x, point.y);
    context.stroke();
    this.lastX = point.x;
    this.lastY = point.y;
    this.hasSignature.set(true);
  }

  stopDrawing(): void {
    this.drawing = false;
  }

  clearSignature(canvas: HTMLCanvasElement): void {
    const context = canvas.getContext('2d');
    context?.clearRect(0, 0, canvas.width, canvas.height);
    this.hasSignature.set(false);
  }

  confirm(signatureCanvas: HTMLCanvasElement): void {
    const order = this.selected();
    if (!order) {
      this.error.set('Sélectionnez un colis avant de continuer.');
      return;
    }
    const photo = this.photoFile();
    if (!this.hasSignature() || !photo) {
      this.error.set('Ajoutez la signature et une photo avant de confirmer.');
      return;
    }
    if (order.statut !== 'ASSIGNEE' && order.statut !== 'EN_COURS') {
      this.error.set('Ce colis ne peut pas être confirmé dans son état actuel.');
      return;
    }
    this.busy.set(true);
    this.error.set('');
    signatureCanvas.toBlob(
      (signature) => {
        if (!signature) {
          this.error.set('Impossible de préparer la signature. Réessayez.');
          this.busy.set(false);
          return;
        }
        const start = order.statut === 'ASSIGNEE' ? this.api.startDelivery(order.id) : of(order);
        start
          .pipe(
            switchMap(() => this.api.uploadDeliveryProof(order.id, signature, photo)),
            switchMap(() => this.api.deliver(order.id)),
          )
          .subscribe({
            next: (updated) => {
              this.orders.update((rows) => rows.map((row) => (row.id === updated.id ? updated : row)));
              this.selected.set(updated);
              this.message.set('Livraison confirmée. La signature et la photo ont été enregistrées.');
              this.busy.set(false);
            },
            error: (error: { error?: { message?: string } }) => {
              this.error.set(error.error?.message ?? 'Impossible de confirmer la livraison.');
              this.busy.set(false);
            },
          });
      },
      'image/png',
    );
  }

  private point(canvas: HTMLCanvasElement, event: PointerEvent): { x: number; y: number } {
    const bounds = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - bounds.left) * canvas.width) / bounds.width,
      y: ((event.clientY - bounds.top) * canvas.height) / bounds.height,
    };
  }

  private normalizedTrackingValue(raw: string): string {
    const value = raw.trim();
    try {
      const url = new URL(value);
      const trackingNumber =
        url.searchParams.get('trackingNumber') ??
        url.searchParams.get('tracking') ??
        url.pathname.split('/').filter(Boolean).pop();
      return decodeURIComponent(trackingNumber ?? value).toLowerCase();
    } catch {
      return value.toLowerCase();
    }
  }

  private isExpectedScanMiss(error: Exception): boolean {
    return (
      error instanceof NotFoundException ||
      error instanceof ChecksumException ||
      error instanceof FormatException
    );
  }

  private cameraErrorMessage(error: unknown): string {
    if (error instanceof DOMException && error.name === 'NotAllowedError') {
      return 'Autorisez l’accès à la caméra dans votre navigateur, puis réessayez.';
    }
    if (error instanceof DOMException && error.name === 'NotFoundError') {
      return 'Aucune caméra n’a été détectée sur cet appareil.';
    }
    return 'Impossible de démarrer la caméra. Vérifiez ses permissions et réessayez.';
  }
}
