import { ChangeDetectionStrategy, Component } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-bottom-tab-bar',
  standalone: true,
  imports: [MatIconModule, RouterLink, RouterLinkActive],
  templateUrl: './bottom-tab-bar.html',
  styleUrl: './bottom-tab-bar.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BottomTabBarComponent {}
