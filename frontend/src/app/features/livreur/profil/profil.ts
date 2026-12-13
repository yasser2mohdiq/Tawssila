import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { Router } from '@angular/router';
import { ApiDocument, ApiStatsLivreur } from '../../../core/models/backend';
import { Auth } from '../../../core/services/auth';
import { WorkspaceApi } from '../../../core/services/workspace-api';
import { CourierLocation } from '../../../core/services/courier-location';

@Component({
  selector: 'app-livreur-profil',
  standalone: true,
  imports: [DatePipe, MatIconModule],
  templateUrl: './profil.html',
  styleUrl: './profil.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfilPage implements OnInit {
  private readonly api = inject(WorkspaceApi);
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);
  private readonly courierLocation = inject(CourierLocation);

  readonly user = this.auth.user;
  readonly stats = signal<ApiStatsLivreur | null>(null);
  readonly documents = signal<ApiDocument[]>([]);
  readonly documentsUnavailable = signal(false);

  logout(): void {
    this.courierLocation.stop();
    this.auth.logout();
    void this.router.navigateByUrl('/login');
  }

  ngOnInit(): void {
    this.api
      .driverStats()
      .subscribe({ next: (stats) => this.stats.set(stats), error: () => this.stats.set(null) });
    this.api.driverDocuments().subscribe({
      next: (documents) => this.documents.set(documents),
      error: () => this.documentsUnavailable.set(true),
    });
  }
}
