import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import {
  ApiCommande,
  ApiCommandeStatus,
  ApiFacture,
  ApiHistorique,
  ApiTypeIncident,
} from '../models/backend';
import { HistoriqueStatut, STATUT_META, Statut } from '../models/entities';
import { apiCommandeStatusToStatut } from '../models/api-status';
import { WorkspaceApi } from './workspace-api';

export interface ClientInvoice {
  id: number;
  reference: string;
  date: string;
  montant: number;
  commandeId: number;
  modePaiement: string;
  statutPaiement: string;
}

export interface ClientProblemReceipt {
  reference: string;
}

@Injectable({ providedIn: 'root' })
export class ClientPortal {
  private readonly api = inject(WorkspaceApi);

  orders(): Observable<ApiCommande[]> {
    return this.api.clientOrders();
  }

  order(id: number): Observable<ApiCommande> {
    return this.api.clientOrderDetail(id);
  }

  history(id: number): Observable<ApiHistorique[]> {
    return this.api.history(id);
  }

  invoices(): Observable<ClientInvoice[]> {
    return this.api.clientInvoices().pipe(map((items) => items.map((invoice) => this.toInvoice(invoice))));
  }

  downloadInvoice(id: number): Observable<Blob> {
    return this.api.downloadInvoicePdf(id);
  }

  declareProblem(
    orderId: number,
    type: ApiTypeIncident,
    description: string,
  ): Observable<ClientProblemReceipt> {
    return this.api
      .declareClientIncident(orderId, { type, description })
      .pipe(map((incident) => ({ reference: `INC-${incident.id}` })));
  }

  toStatut(status: ApiCommandeStatus): Statut {
    return apiCommandeStatusToStatut(status);
  }

  toHistory(history: ApiHistorique[]): HistoriqueStatut[] {
    return history.map((entry) => ({
      statut: this.toStatut(entry.statut),
      date: entry.date,
      commentaire: entry.commentaire ?? STATUT_META[this.toStatut(entry.statut)].label,
    }));
  }

  private toInvoice(invoice: ApiFacture): ClientInvoice {
    return {
      id: invoice.id,
      reference: invoice.reference,
      commandeId: invoice.commandeId,
      date: invoice.issuedAt,
      montant: invoice.montant,
      modePaiement: invoice.modePaiement ?? 'COD',
      statutPaiement: invoice.statutPaiement,
    };
  }
}
