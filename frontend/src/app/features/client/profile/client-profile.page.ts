import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { BackendUser } from '../../../core/models/user';
import { Auth } from '../../../core/services/auth';

@Component({
  selector: 'app-client-profile-page',
  standalone: true,
  imports: [MatIconModule, RouterLink],
  templateUrl: './client-profile.page.html',
  styleUrl: './client-profile.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClientProfilePage implements OnInit {
  readonly auth = inject(Auth);
  private readonly router = inject(Router);

  readonly profile = signal<BackendUser | null>(null);
  readonly loading = signal(true);
  readonly error = signal('');

  readonly initials = computed(() => {
    const name = (this.profile()?.nom ?? this.auth.user()?.nom)?.trim();
    return name
      ? name
          .split(/\s+/)
          .slice(0, 2)
          .map((part) => part[0]?.toUpperCase() ?? '')
          .join('')
      : 'CL';
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.auth.me().subscribe({
      next: (profile) => {
        this.profile.set(profile);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Impossible de charger les informations du profil.');
        this.loading.set(false);
      },
    });
  }

  logout(): void {
    this.auth.logout();
    void this.router.navigate(['/login']);
  }
}
