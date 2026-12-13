import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { Router } from '@angular/router';
import { ApiDocument } from '../../../core/models/backend';
import { Auth } from '../../../core/services/auth';
import { WorkspaceApi } from '../../../core/services/workspace-api';

@Component({
  selector: 'app-driver-documents-page',
  standalone: true,
  imports: [DatePipe, FormsModule, MatIconModule],
  templateUrl: './driver-documents.page.html',
  styleUrl: './driver-documents.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DriverDocumentsPage implements OnInit {
  private readonly api = inject(WorkspaceApi);
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);

  readonly user = this.auth.user;
  readonly documents = signal<ApiDocument[]>([]);
  readonly loading = signal(true);
  readonly uploading = signal(false);
  readonly message = signal('');
  readonly error = signal('');

  readonly docType = signal('PERMIS_CONDUIRE');
  readonly selectedFile = signal<File | null>(null);
  readonly requiredDocumentTypes = [
    'CIN',
    'PERMIS_CONDUIRE',
    'CARTE_GRISE',
    'ASSURANCE',
  ] as const;

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.api.driverDocuments().subscribe({
      next: (rows) => {
        this.documents.set(rows);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Impossible de charger vos documents.');
        this.loading.set(false);
      },
    });
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    if (file && file.size > 5 * 1024 * 1024) {
      this.error.set('Le fichier ne doit pas dépasser 5 Mo.');
      input.value = '';
      this.selectedFile.set(null);
      return;
    }
    this.error.set('');
    this.selectedFile.set(file);
  }

  hasDocument(type: string): boolean {
    return this.documents().some((document) => document.type === type);
  }

  documentLabel(type: string): string {
    return (
      {
        CIN: 'Carte nationale (CIN)',
        PERMIS_CONDUIRE: 'Permis de conduire',
        CARTE_GRISE: 'Carte grise',
        ASSURANCE: "Attestation d'assurance",
      }[type] ?? type
    );
  }

  checkApproval(): void {
    this.error.set('');
    this.message.set('');
    this.auth.refreshCurrentUser().subscribe({
      next: (user) => {
        if (user.actif) {
          this.message.set('Votre compte est validé. Bienvenue dans votre espace livreur.');
          void this.router.navigateByUrl('/livreur/tournee');
        } else {
          this.message.set('Votre dossier est toujours en cours de vérification.');
        }
      },
      error: () => this.error.set('Impossible de vérifier le statut de votre compte.'),
    });
  }

  upload(input: HTMLInputElement): void {
    const file = this.selectedFile();
    if (!file) {
      this.error.set('Veuillez choisir un fichier à envoyer.');
      return;
    }
    this.uploading.set(true);
    this.error.set('');
    this.message.set('');
    this.api.uploadDriverDocument(this.docType(), file).subscribe({
      next: (doc) => {
        this.documents.update((list) => [doc, ...list]);
        this.selectedFile.set(null);
        input.value = '';
        this.uploading.set(false);
        this.message.set(`Document "${doc.nomFichier}" téléversé.`);
      },
      error: (err: { error?: { message?: string } }) => {
        this.error.set(err.error?.message ?? 'Échec de l’envoi du document.');
        this.uploading.set(false);
      },
    });
  }

  remove(id: number): void {
    this.error.set('');
    this.message.set('');
    this.api.deleteDriverDocument(id).subscribe({
      next: () => {
        this.documents.update((list) => list.filter((d) => d.id !== id));
        this.message.set('Document supprimé.');
      },
      error: (err: { error?: { message?: string } }) => {
        this.error.set(err.error?.message ?? 'Suppression impossible.');
      },
    });
  }
}
