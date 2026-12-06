import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { Router, RouterLink } from '@angular/router';
import { Auth } from '../../../core/services/auth';

@Component({
  imports: [ReactiveFormsModule, RouterLink, MatIconModule, MatButtonModule, MatFormFieldModule, MatInputModule],
  selector: 'app-register',
  styleUrl: './register.scss',
  templateUrl: './register.html',
})
export class Register {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);

  readonly loading = signal(false);
  readonly error = signal('');
  readonly form = this.fb.nonNullable.group({
    nom: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    telephone: ['', Validators.pattern(/^[+\d\s()-]{8,}$/)],
    password: ['', [Validators.required, Validators.minLength(8)]],
  });

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    this.error.set('');
    this.auth.register(this.form.getRawValue()).subscribe({
      next: user => void this.router.navigateByUrl(this.auth.redirectForRole(user.role)),
      error: (cause: HttpErrorResponse) => {
        this.loading.set(false);
        const fieldErrors = cause.error?.fieldErrors as Record<string, string> | undefined;
        if (fieldErrors) {
          for (const [field, message] of Object.entries(fieldErrors)) {
            const controlName = field === 'motDePasse' ? 'password' : field;
            const control = this.form.get(controlName);
            if (control) control.setErrors({ ...control.errors, server: message });
          }
        }
        this.error.set(this.messageFor(cause));
      },
    });
  }

  private messageFor(cause: HttpErrorResponse): string {
    if (cause.status === 0) return 'Impossible de joindre le serveur. Vérifiez que le backend Spring Boot est démarré sur le port 8080.';
    if (typeof cause.error?.message === 'string') return cause.error.message;
    if (cause.status >= 500) return 'Le serveur a rencontré une erreur. Consultez les logs du backend.';
    return 'La création du compte a échoué. Réessayez.';
  }
}
