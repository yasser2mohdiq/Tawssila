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
    service.stop();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('refreshes stationary positions, ignores late fixes and allows immediate restart', () => {
    vi.useFakeTimers();
    const fix = { coords: { latitude: 34, longitude: -6 } } as GeolocationPosition;
    const gps = navigator.geolocation;
    gps.getCurrentPosition = vi.fn(success => success(fix));
    const upload = TestBed.inject(WorkspaceApi).updateCourierLocation;
    service.start();
    expect(service.confirmed()).toBe(false);
    const send = vi.mocked(gps.watchPosition).mock.calls[0][0];
    send(fix);
    expect(service.confirmed()).toBe(true);
    vi.advanceTimersByTime(150000);
    expect(upload).toHaveBeenCalledTimes(6);
    service.stop();
    vi.advanceTimersByTime(30000);
    send(fix);
    expect(upload).toHaveBeenCalledTimes(6);
    service.start();
    vi.mocked(gps.watchPosition).mock.calls[1][0](fix);
    expect(upload).toHaveBeenCalledTimes(7);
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
