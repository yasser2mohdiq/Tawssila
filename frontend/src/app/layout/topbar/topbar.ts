import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  OnInit,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatIconModule } from '@angular/material/icon';
import { Router } from '@angular/router';
import { timer } from 'rxjs';
import { ApiNotification } from '../../core/models/backend';
import { UserRole } from '../../core/models/user';
import { Auth } from '../../core/services/auth';
import { DashboardService } from '../../core/services/dashboard.service';
import { WorkspaceApi } from '../../core/services/workspace-api';
import { CourierLocation } from '../../core/services/courier-location';

const ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: 'Administrateur',
  DISPATCHER: 'Dispatcher',
  LIVREUR: 'Livreur',
  CLIENT: 'Client',
};

@Component({
  selector: 'app-topbar',
  standalone: true,
  imports: [MatIconModule, DatePipe],
  templateUrl: './topbar.html',
  styleUrl: './topbar.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TopbarComponent implements OnInit {
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);
  private readonly dashboardService = inject(DashboardService);
  private readonly api = inject(WorkspaceApi);
  private readonly courierLocation = inject(CourierLocation);
  private readonly destroyRef = inject(DestroyRef);

  readonly pageTitle = input<string>('Dashboard');
  readonly menuToggle = output<void>();

  readonly searchQuery = this.dashboardService.searchQuery;
  readonly notificationsOpen = signal(false);
  readonly notifications = signal<ApiNotification[]>([]);
  readonly notificationError = signal('');
  readonly trackingQuery = signal('');

  readonly unreadCount = computed(() =>
    this.notifications().filter((n) => !n.lue).length,
  );

  readonly isAdminOrDispatcher = computed(() => {
    const role = this.auth.user()?.role;
    return role === 'ADMIN' || role === 'DISPATCHER';
  });

  readonly isClientOrDriver = computed(() => {
    const role = this.auth.user()?.role;
    return role === 'CLIENT' || role === 'LIVREUR';
  });

  readonly userName = computed(() => this.auth.user()?.nom ?? 'Utilisateur');

  readonly userRoleLabel = computed(() => {
    const role = this.auth.user()?.role;
    return role ? ROLE_LABELS[role] : '';
  });

  readonly userInitials = computed(() => {
    const parts = this.userName().trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) {
      return 'TW';
    }
    if (parts.length === 1) {
      return parts[0].slice(0, 2).toUpperCase();
    }
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  });

  ngOnInit(): void {
    timer(0, 12000)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.loadNotifications());
  }

  loadNotifications(): void {
    if (!this.auth.isAuthenticated()) {
      return;
    }
    this.api.notifications().subscribe({
      next: (list) => {
        this.notifications.set(list);
        this.dashboardService.unreadNotifications.set(list.filter((n) => !n.lue).length);
        this.notificationError.set('');
      },
      error: () => this.notificationError.set('Impossible de charger les notifications.'),
    });
  }

  toggleNotifications(): void {
    this.notificationsOpen.update((open) => !open);
    if (this.notificationsOpen()) {
      this.loadNotifications();
    }
  }

  markRead(notif: ApiNotification): void {
    if (notif.lue) {
      return;
    }
    this.notificationError.set('');
    this.api.markNotificationRead(notif.id).subscribe({
      next: (updated) =>
        this.notifications.update((list) => list.map((n) => (n.id === updated.id ? updated : n))),
      error: () => this.notificationError.set('Impossible d’enregistrer la lecture. Réessayez.'),
    });
  }

  markAllRead(): void {
    this.notificationError.set('');
    this.api.markAllNotificationsRead().subscribe({
      next: () => {
        this.notifications.update((list) => list.map((n) => ({ ...n, lue: true })));
        this.dashboardService.unreadNotifications.set(0);
      },
      error: () => this.notificationError.set('Impossible d’enregistrer cette action. Réessayez.'),
    });
  }

  onSearchInput(event: Event): void {
    const target = event.target as HTMLInputElement | null;
    this.dashboardService.setSearchQuery(target?.value ?? '');
  }

  clearSearch(): void {
    this.dashboardService.setSearchQuery('');
  }

  submitTracking(): void {
    const trackingNumber = this.trackingQuery().trim();
    if (trackingNumber) {
      void this.router.navigate(['/suivi', trackingNumber]);
    }
  }

  onTrackingInput(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLInputElement) {
      this.trackingQuery.set(target.value);
    }
  }

  logout(): void {
    if (this.auth.user()?.role === 'LIVREUR') {
      this.courierLocation.stop();
    }
    this.auth.logout();
    void this.router.navigate(['/login']);
  }
}
