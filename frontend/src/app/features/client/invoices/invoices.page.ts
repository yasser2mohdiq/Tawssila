import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { ClientInvoice, ClientPortal } from '../../../core/services/client-portal';

@Component({
  selector: 'app-client-invoices-page',
  standalone: true,
  imports: [DatePipe, DecimalPipe],
  templateUrl: './invoices.page.html',
  styleUrl: './invoices.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClientInvoicesPage implements OnInit {
  private readonly portal = inject(ClientPortal);

  readonly invoices = signal<ClientInvoice[]>([]);
  readonly loading = signal(true);
  readonly downloadingId = signal<number | null>(null);
  readonly error = signal('');

  ngOnInit(): void {
    this.portal.invoices().subscribe({
      next: (invoices) => {
        this.invoices.set(invoices);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Impossible de charger vos factures.');
        this.loading.set(false);
      },
    });
  }

  download(invoice: ClientInvoice): void {
    if (this.downloadingId() !== null) return;
    this.error.set('');
    this.downloadingId.set(invoice.id);
    this.portal.downloadInvoice(invoice.id).subscribe({
      next: (pdf) => {
        const url = URL.createObjectURL(pdf);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${invoice.reference}.pdf`;
        link.click();
        URL.revokeObjectURL(url);
        this.downloadingId.set(null);
      },
      error: () => {
        this.error.set(
          'Téléchargement impossible. Vérifiez que les informations légales de l’entreprise sont renseignées dans Paramètres.',
        );
        this.downloadingId.set(null);
      },
    });
  }
}
