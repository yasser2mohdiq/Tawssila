import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { WorkspaceApi } from './workspace-api';
import { CourierLocation } from './courier-location';

describe('CourierLocation', () => {
  let service: CourierLocation;
  let clearWatch: ReturnType<typeof vi.fn>;
  let stopCourierLocationSharing: ReturnType<typeof vi.fn>;
  let onError: PositionErrorCallback | undefined;

  beforeEach(() => {
    clearWatch = vi.fn();
    stopCourierLocationSharing = vi.fn(() => of(void 0));
    const watchPosition = vi.fn(
      (_success: PositionCallback, error: PositionErrorCallback) => {
        onError = error;
        return 17;
      },
    );
    vi.stubGlobal('navigator', {
      geolocation: { watchPosition, clearWatch },
    });
    TestBed.configureTestingModule({
      providers: [
        CourierLocation,
        {
          provide: WorkspaceApi,
          useValue: {
            updateCourierLocation: vi.fn(() => of({})),
            stopCourierLocationSharing,
          },
        },
      ],
    });
    service = TestBed.inject(CourierLocation);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('keeps sharing active after a temporary geolocation error until explicitly stopped', () => {
    service.start();

    onError?.({
      code: 2,
      message: 'Position unavailable',
      PERMISSION_DENIED: 1,
      POSITION_UNAVAILABLE: 2,
      TIMEOUT: 3,
    });

    expect(service.sharing()).toBe(true);
    expect(clearWatch).not.toHaveBeenCalled();

    service.stop();

    expect(service.sharing()).toBe(false);
    expect(clearWatch).toHaveBeenCalledWith(17);
    expect(stopCourierLocationSharing).toHaveBeenCalledOnce();
  });
});
