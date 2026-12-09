import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { ClientPortal } from '../../../core/services/client-portal';
import { WorkspaceApi } from '../../../core/services/workspace-api';
import { Orders } from './orders';

describe('Orders', () => {
  let component: Orders;
  let fixture: ComponentFixture<Orders>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Orders],
      providers: [
        provideRouter([]),
        { provide: ClientPortal, useValue: { orders: () => of([]) } },
        { provide: WorkspaceApi, useValue: { cancelOrder: () => of(null) } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Orders);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('shows the client parcels page', () => {
    expect(fixture.nativeElement.textContent).toContain('Mes colis');
  });
});
