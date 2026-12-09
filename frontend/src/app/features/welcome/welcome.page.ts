import { Component, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { Router, RouterLink } from '@angular/router';

@Component({
  selector: 'app-welcome',
  standalone: true,
  imports: [MatIconModule, RouterLink],
  templateUrl: './welcome.page.html',
  styleUrl: './welcome.page.scss',
})
export class WelcomePage {
  private readonly router = inject(Router);

  continueAs(role: 'CLIENT' | 'LIVREUR'): void {
    void this.router.navigate(['/register'], {
      queryParams: { role },
    });
  }
}
