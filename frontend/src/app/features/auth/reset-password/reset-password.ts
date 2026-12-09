import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Auth } from '../../../core/services/auth';

@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, MatIconModule, MatButtonModule, MatFormFieldModule, MatInputModule],
  templateUrl: './reset-password.html',
  styleUrl: './reset-password.scss',
})
export class ResetPassword implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(Auth);
  private readonly route = inject(ActivatedRoute);

  readonly token = signal('');
  readonly loading = signal(false);
  readonly done = signal(false);
  readonly error = signal('');
  readonly form = this.fb.nonNullable.group({
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
    confirmation: ['', Validators.required],
  });

  ngOnInit(): void {
    this.token.set(this.route.snapshot.queryParamMap.get('token')?.trim() ?? '');
  }

  submit(): void {
    this.form.markAllAsTouched();
    this.error.set('');
    if (!this.token()) {
      this.error.set('Le lien de réinitialisation est invalide ou incomplet.');
      return;
    }
    if (this.form.invalid || this.loading()) return;

    const { password, confirmation } = this.form.getRawValue();
    if (password !== confirmation) {
      this.error.set('Les deux mots de passe ne correspondent pas.');
      return;
    }

    this.loading.set(true);
    this.auth.resetPassword(this.token(), password).subscribe({
      next: () => {
        this.done.set(true);
        this.form.reset({ password: '', confirmation: '' });
        this.loading.set(false);
      },
      error: (problem: { error?: { message?: string } }) => {
        this.error.set(
          problem.error?.message ?? 'Le lien a expiré ou est invalide. Demandez-en un nouveau.',
        );
        this.loading.set(false);
      },
    });
  }
}
