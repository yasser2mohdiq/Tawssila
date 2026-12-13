import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { Auth } from '../../../core/services/auth';
import { WorkspaceApi } from '../../../core/services/workspace-api';
import { ClientNewOrderPage } from './new-order.page';

describe('ClientNewOrderPage', () => {
  let component: ClientNewOrderPage;
  let fixture: ComponentFixture<ClientNewOrderPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ClientNewOrderPage],
      providers: [
        provideRouter([]),
        {
          provide: Auth,
          useValue: { user: () => null },
        },
        {
          provide: WorkspaceApi,
          useValue: {
            zones: () =>
              of([
                {
                  id: 1,
                  nom: 'Casablanca',
                  region: 'Casablanca-Settat',
                  niveauDistance: 'MEME_VILLE',
                  tarifBase: 20,
                  prixParKm: null,
                },
              ]),
            adresses: () => of([]),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ClientNewOrderPage);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('requires collection details before advancing', () => {
    component.next();
    expect(component.step()).toBe(0);

    component.form.controls.adresseDepart.setValue('Rue 1, Casablanca');
    component.next();
    expect(component.step()).toBe(1);
  });

  it('validates recipient phone and positive parcel weight', () => {
    component.form.controls.adresseDepart.setValue('Rue 1, Casablanca');
    component.next();
    component.form.controls.destinataireNom.setValue('Samira');
    component.form.controls.adresseArrivee.setValue('Rue 2, Casablanca');
    component.form.controls.destinataireTelephone.setValue('abc');
    component.next();
    expect(component.step()).toBe(1);

    component.form.controls.destinataireTelephone.setValue('+212 600 000 000');
    component.form.controls.zoneId.setValue(1);
    component.next();
    expect(component.step()).toBe(2);

    component.form.controls.poids.setValue(0);
    component.next();
    expect(component.step()).toBe(2);

    component.form.controls.poids.setValue(0.5);
    component.form.controls.dimensions.setValue('30 × 20 × 10 cm');
    component.next();
    expect(component.step()).toBe(3);
  });

  it('calculates city prices with the weight surcharge', () => {
    component.form.controls.zoneId.setValue(1);
    component.form.controls.poids.setValue(5);
    expect(component.estimatedPrice()).toBe(20);

    component.form.controls.poids.setValue(5.1);
    expect(component.estimatedPrice()).toBe(25);
  });
});
