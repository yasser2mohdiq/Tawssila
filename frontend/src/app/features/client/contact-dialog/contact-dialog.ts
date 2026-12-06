import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';

@Component({ selector: 'app-contact-dialog', imports: [ReactiveFormsModule, MatButtonModule, MatDialogModule, MatFormFieldModule, MatInputModule], template: `<h2 mat-dialog-title>Contacter Tawssila</h2><mat-dialog-content><p class="contact-copy">Notre équipe est disponible pour vous aider.</p><p><strong>Email :</strong> <a href="mailto:support@tawssila.ma">support@tawssila.ma</a><br><strong>Téléphone :</strong> <a href="tel:+212522000000">+212 5 22 00 00 00</a></p><form [formGroup]="form" (ngSubmit)="send()"><mat-form-field appearance="outline"><mat-label>Votre message</mat-label><textarea matInput rows="4" formControlName="message" aria-label="Votre message"></textarea></mat-form-field><mat-dialog-actions align="end"><button mat-button type="button" (click)="close()">Fermer</button><button mat-flat-button color="primary" type="submit" [disabled]="form.invalid">Ouvrir mon email</button></mat-dialog-actions></form></mat-dialog-content>` })
export class ContactDialog {
  private readonly ref = inject(MatDialogRef<ContactDialog>);
  private readonly fb = inject(FormBuilder);
  readonly form = this.fb.nonNullable.group({ message: ['', [Validators.required, Validators.maxLength(1000)]] });
  close(): void { this.ref.close(); }
  send(): void { if (this.form.invalid) return; const body = encodeURIComponent(this.form.controls.message.value); window.location.href = `mailto:support@tawssila.ma?subject=Demande%20d%27aide%20Tawssila&body=${body}`; this.ref.close(); }
}
