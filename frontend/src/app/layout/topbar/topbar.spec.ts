import { provideHttpClient } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { throwError } from 'rxjs';
import { ApiNotification } from '../../core/models/backend';
import { Auth } from '../../core/services/auth';
import { DashboardService } from '../../core/services/dashboard.service';
import { WorkspaceApi } from '../../core/services/workspace-api';
import { TopbarComponent } from './topbar';

describe('TopbarComponent', () => {
  let fixture: ComponentFixture<TopbarComponent>;
  let authSpy: {
    user: () => null;
    isAuthenticated: () => boolean;
    logout: ReturnType<typeof vi.fn>;
  };
  let router: Router;
  const workspaceApi = {
    notifications: vi.fn(),
    markNotificationRead: vi.fn(() => throwError(() => new Error('offline'))),
    markAllNotificationsRead: vi.fn(() => throwError(() => new Error('offline'))),
  };

  beforeEach(async () => {
    authSpy = {
      user: () => null,
      isAuthenticated: () => false,
      logout: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [TopbarComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        { provide: Auth, useValue: authSpy },
        { provide: WorkspaceApi, useValue: workspaceApi },
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
    fixture = TestBed.createComponent(TopbarComponent);
    fixture.detectChanges();
  });

  it('should render Déconnexion button and call auth.logout then navigate to /login', () => {
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const button = (fixture.nativeElement as HTMLElement).querySelector(
      '.logout-btn',
    ) as HTMLButtonElement | null;

    expect(button).toBeTruthy();
    expect(button?.textContent).toContain('Déconnexion');

    button?.click();

    expect(authSpy.logout).toHaveBeenCalledTimes(1);
    expect(navigateSpy).toHaveBeenCalledWith(['/login']);
  });

  it('does not show notification reads as saved when the API fails', () => {
    const notification: ApiNotification = {
      id: 1,
      type: 'COMMANDE',
      message: 'Commande mise à jour',
      lue: false,
      createdAt: '2026-12-09T00:00:00Z',
    };
    const component = fixture.componentInstance;
    component.notifications.set([notification]);
    component.markRead(notification);

    expect(component.notifications()[0].lue).toBe(false);
    expect(component.notificationError()).toContain('Impossible d’enregistrer');

    const dashboard = TestBed.inject(DashboardService);
    dashboard.unreadNotifications.set(1);
    component.markAllRead();

    expect(component.notifications()[0].lue).toBe(false);
    expect(dashboard.unreadNotifications()).toBe(1);
    expect(component.notificationError()).toContain('Impossible d’enregistrer');
  });
});
