import { Injectable, signal } from '@angular/core';
import { WorkspaceApi } from './workspace-api';
import { Subscription, timeout } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class CourierLocation {
  readonly sharing = signal(false);
  readonly confirmed = signal(false);
  private refresh?: ReturnType<typeof setInterval>;
  private upload?: Subscription;
  private session = 0;
  readonly error = signal('');

  private watchId: number | null = null;
  private lastSentAt = 0;

  constructor(private readonly api: WorkspaceApi) {}

  start(): void {
    if (this.watchId !== null) return;
    if (globalThis.isSecureContext === false) {
      this.error.set('Pour le GPS, ouvrez Tawssila en HTTPS ou sur localhost.');
      return;
    }
    if (!navigator.geolocation) {
      this.error.set('La géolocalisation n’est pas disponible sur cet appareil.');
      return;
    }

    this.error.set('');
    this.sharing.set(true);
    const session = ++this.session;
    const options = { enableHighAccuracy: true, maximumAge: 10000, timeout: 20000 };
    const send = (position: GeolocationPosition) => {
      if (session !== this.session || (this.upload && !this.upload.closed)) return;
      const now = Date.now();
      if (now - this.lastSentAt < 10000) return;
      this.lastSentAt = now;
      this.upload = this.api
        .updateCourierLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        })
        .pipe(timeout(15000))
        .subscribe({
          next: () => {
            this.confirmed.set(true);
            this.error.set('');
          },
          error: () => {
            this.confirmed.set(false);
            this.error.set(
              'Envoi GPS impossible. Vérifiez votre connexion et votre session livreur.',
            );
          },
        });
    };
    const fail = (problem: GeolocationPositionError) => {
      if (session !== this.session) return;
      this.confirmed.set(false);
      if (problem.code === 1) {
        this.stop();
        this.error.set('Autorisez la localisation dans le navigateur, puis relancez le partage.');
      } else {
        this.error.set('GPS indisponible. Nouvelle tentative automatique.');
      }
    };
    this.watchId = navigator.geolocation.watchPosition(send, fail, options);
    // A stationary device may emit no watch events before the server expires the fix.
    this.refresh = setInterval(() => {
      navigator.geolocation.getCurrentPosition(send, fail, options);
    }, 30000);
  }

  stop(): void {
    const wasSharing = this.sharing();
    this.session++;
    clearInterval(this.refresh);
    this.upload?.unsubscribe();
    this.lastSentAt = 0;
    this.confirmed.set(false);
    if (this.watchId !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(this.watchId);
    }
    this.watchId = null;
    this.sharing.set(false);
    this.error.set('');
    if (wasSharing) {
      this.api.stopCourierLocationSharing().subscribe({
        error: () =>
          this.error.set(
            'Le partage a été arrêté sur cet appareil, mais le serveur n’a pas pu être informé.',
          ),
      });
    }
  }
}
