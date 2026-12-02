import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Auth } from '../../../core/services/auth';
import { HttpErrorResponse } from '@angular/common/http';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';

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
    cin: [''],
    adresse: [''],
    role: ['CLIENT' as 'CLIENT' | 'LIVREUR'],
    password: ['', [Validators.required, Validators.minLength(8)]],
  });

  setRole(role: 'CLIENT' | 'LIVREUR'): void {
    this.form.controls.role.setValue(role);
    this.form.controls.cin.reset();
    this.form.controls.adresse.reset();
  }

  submit(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.loading.set(true);
    this.error.set('');
    const value = this.form.getRawValue();
    this.auth.register({
      nom: value.nom,
      email: value.email,
      password: value.password,
      telephone: value.telephone,
      role: value.role,
      cin: value.role === 'LIVREUR' ? value.cin : undefined,
      adresse: value.role === 'CLIENT' ? value.adresse : undefined,
    }).subscribe({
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
        this.error.set(typeof cause.error?.message === 'string' ? cause.error.message : 'La création du compte a échoué. Réessayez.');
      }
    });
  }
}
