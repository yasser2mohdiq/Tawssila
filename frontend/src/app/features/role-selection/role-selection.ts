import { Component, inject, OnInit } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { Router, RouterLink } from '@angular/router';
import { Auth } from '../../core/services/auth';

@Component({
  selector: 'app-role-selection',
  imports: [MatIconModule, RouterLink],
  styleUrl: './role-selection.scss',
  templateUrl: './role-selection.html',
})
export class RoleSelection implements OnInit {
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);

  ngOnInit(): void {
    const user = this.auth.user();
    if (user) void this.router.navigateByUrl(this.auth.redirectForRole(user.role));
  }
}
