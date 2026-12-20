import { TestBed } from '@angular/core/testing';
import { Auth } from './auth';

describe('Auth', () => {
  let service: Auth;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(Auth);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('routes pending drivers to document submission', () => {
    expect(service.redirectForRole('LIVREUR', false)).toBe('/driver/documents');
    expect(service.redirectForRole('LIVREUR', true)).toBe('/livreur/tournee');
  });
});
