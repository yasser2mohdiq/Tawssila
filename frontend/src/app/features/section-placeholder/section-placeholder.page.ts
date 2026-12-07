import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { map } from 'rxjs';

@Component({
  selector: 'app-section-placeholder-page',
  standalone: true,
  imports: [MatIconModule, RouterLink],
  templateUrl: './section-placeholder.page.html',
  styleUrl: './section-placeholder.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SectionPlaceholderPage {
  private readonly route = inject(ActivatedRoute);

  readonly section = toSignal(
    this.route.data.pipe(
      map((data) => ({
        title: (data['title'] as string | undefined) ?? 'Module',
        description:
          (data['description'] as string | undefined) ??
          'Ce module Tawssila est prêt pour le branchement API.',
        icon: (data['icon'] as string | undefined) ?? 'space_dashboard',
      })),
    ),
    {
      initialValue: {
        title: 'Module',
        description: 'Ce module Tawssila est prêt pour le branchement API.',
        icon: 'space_dashboard',
      },
    },
  );
}
