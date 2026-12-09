import { TestBed } from '@angular/core/testing';
import { firstValueFrom, of } from 'rxjs';
import { WorkspaceApi } from './workspace-api';
import { Tracking } from './tracking';

describe('Tracking', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [{ provide: WorkspaceApi, useValue: { track: () => of([]) } }],
    });
  });

  it('treats an empty API response as a missing parcel', async () => {
    const result = await firstValueFrom(
      TestBed.inject(Tracking).getByTrackingNumber('TAW-A6C4F36605'),
    );

    expect(result).toBeNull();
  });
});
