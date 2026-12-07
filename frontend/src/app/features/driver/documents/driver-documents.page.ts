import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ApiDocument } from '../../../core/models/backend';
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

  readonly documents = signal<ApiDocument[]>([]);
  readonly loading = signal(true);
  readonly uploading = signal(false);
  readonly message = signal('');
  readonly error = signal('');

  readonly docType = signal('PERMIS_CONDUIRE');
  readonly selectedFile = signal<File | null>(null);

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
    this.selectedFile.set(input.files?.[0] ?? null);
  }

  upload(): void {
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
