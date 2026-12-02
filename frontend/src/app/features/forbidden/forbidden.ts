import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';

@Component({
  selector: 'app-forbidden',
  imports: [RouterLink, MatButtonModule],
  template: '<main class="forbidden"><h1>Accès refusé</h1><p>Votre compte ne dispose pas des droits nécessaires pour consulter cette page.</p><a mat-flat-button routerLink="/">Retour à mon espace</a></main>',
  styles: [':host{display:grid;min-height:100dvh;place-items:center;padding:24px}.forbidden{text-align:center;max-width:440px}.forbidden p{margin:16px 0 24px;color:#667085}'],
})
export class Forbidden {}
