import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { Auth } from '../../../core/services/auth';
import { ResetPassword } from './reset-password';

describe('ResetPassword', () => {
  let fixture: ComponentFixture<ResetPassword>;
  const resetPassword = vi.fn(() => of(void 0));

  beforeEach(async () => {
    vi.clearAllMocks();
    const queryParamMap = convertToParamMap({ token: 'valid-reset-token' });
    await TestBed.configureTestingModule({
      imports: [ResetPassword],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap } },
        },
        { provide: Auth, useValue: { resetPassword } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ResetPassword);
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('submits the token and matching password, then confirms success', () => {
    const component = fixture.componentInstance;
    component.form.setValue({
      password: 'NewPassword123',
      confirmation: 'NewPassword123',
    });

    component.submit();
    fixture.detectChanges();

    expect(resetPassword).toHaveBeenCalledWith('valid-reset-token', 'NewPassword123');
    expect(component.done()).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('Votre mot de passe a été modifié');
  });

  it('does not submit when the password confirmation differs', () => {
    const component = fixture.componentInstance;
    component.form.setValue({
      password: 'NewPassword123',
      confirmation: 'DifferentPassword',
    });

    component.submit();
    fixture.detectChanges();

    expect(resetPassword).not.toHaveBeenCalled();
    expect(component.error()).toContain('ne correspondent pas');
  });
});
