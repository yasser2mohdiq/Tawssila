import { Injectable, signal } from '@angular/core';
import { WorkspaceApi } from './workspace-api';

@Injectable({ providedIn: 'root' })
export class CourierLocation {
  readonly sharing = signal(false);
  readonly error = signal('');

  private watchId: number | null = null;
  private lastSentAt = 0;

  constructor(private readonly api: WorkspaceApi) {}

  start(): void {
    if (this.watchId !== null) return;
    if (!navigator.geolocation) {
      this.error.set('La géolocalisation n’est pas disponible sur cet appareil.');
      return;
    }

    this.error.set('');
    this.sharing.set(true);
    this.watchId = navigator.geolocation.watchPosition(
      (position) => {
        const now = Date.now();
        if (now - this.lastSentAt < 10000) return;
        this.lastSentAt = now;
        this.api
          .updateCourierLocation({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          })
          .subscribe({
            error: () => this.error.set('Impossible d’envoyer la position. Vérifiez votre connexion.'),
          });
      },
      (problem) => {
        this.error.set(
          problem.code === problem.PERMISSION_DENIED
            ? 'Accès GPS refusé. Autorisez votre position, puis arrêtez et relancez le partage.'
            : 'La position GPS est temporairement indisponible. Le partage reste activé.',
        );
      },
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 20000 },
    );
  }

  stop(): void {
    const wasSharing = this.sharing();
    if (this.watchId !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(this.watchId);
    }
    this.watchId = null;
    this.sharing.set(false);
    this.error.set('');
    if (wasSharing) {
      this.api.stopCourierLocationSharing().subscribe({
        error: () => this.error.set('Le partage a été arrêté sur cet appareil, mais le serveur n’a pas pu être informé.'),
      });
    }
  }
}
