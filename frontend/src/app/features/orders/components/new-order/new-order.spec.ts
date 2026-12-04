import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { Subject } from 'rxjs';
import { NewOrder } from './new-order';
import { OrderService } from '../../services/order.service';
import { OrderTicket } from '../../models/order.model';
import { LanguageService } from '../../../../i18n/language';

describe('NewOrder quick ordering', () => {
  let fixture: ComponentFixture<NewOrder>;
  let component: NewOrder;
  let response: Subject<OrderTicket>;
  let createOrder: ReturnType<typeof vi.fn>;
  let navigateByUrl: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    localStorage.clear();
    response = new Subject<OrderTicket>();
    createOrder = vi.fn(() => response.asObservable());
    navigateByUrl = vi.fn().mockResolvedValue(true);
    await TestBed.configureTestingModule({
      imports: [NewOrder],
      providers: [
        { provide: OrderService, useValue: { createOrder } },
        { provide: Router, useValue: { navigateByUrl } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(NewOrder);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    response.complete();
    document.documentElement.dir = 'ltr';
    document.documentElement.lang = 'en';
  });

  function button(label: string): HTMLButtonElement {
    const buttons = Array.from(
      fixture.nativeElement.querySelectorAll('button'),
    ) as HTMLButtonElement[];
    const found = buttons.find(
      (element) =>
        element.getAttribute('aria-label') === label || element.textContent?.trim() === label,
    );
    if (!found) throw new Error(`Missing button: ${label}`);
    return found;
  }

  it('requires both a table and at least one dish without sending an empty order', () => {
    component.send();
    expect(component.errorMessage()).toBe('Please choose a table.');
    component.selectTable('Table 2');
    component.send();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain(
      'Please add at least one dish.',
    );
    expect(createOrder).not.toHaveBeenCalled();
  });

  it('builds the Stage 3 order through direct controls and preserves the API contract', () => {
    button('Table 2').click();
    button('Add dish: Hummus').click();
    button('Add dish: Chicken Shawarma').click();
    fixture.detectChanges();
    button('Increase quantity: Chicken Shawarma').click();
    fixture.detectChanges();
    expect(component.totalQuantity).toBe(3);
    expect(button('Decrease quantity: Hummus').disabled).toBe(true);
    button('Send to kitchen').click();
    fixture.detectChanges();
    expect(createOrder).toHaveBeenCalledExactlyOnceWith({
      table: 'Table 2',
      dishes: [
        { name: 'Hummus', quantity: 1 },
        { name: 'Chicken Shawarma', quantity: 2 },
      ],
    });
    expect(button('Sending...').disabled).toBe(true);
    component.send();
    component.addDish('Falafel');
    component.selectTable('Table 3');
    component.changeQuantity(0, 1);
    component.removeDish(0);
    expect(createOrder).toHaveBeenCalledTimes(1);
    expect(component.form.getRawValue().table).toBe('Table 2');
    expect(component.dishes.length).toBe(2);
    expect(component.dishQuantity('Hummus')).toBe(1);
  });

  it('merges repeated dishes across categories and never decrements below one', () => {
    component.addDish('Hummus');
    button('Starters').click();
    fixture.detectChanges();
    button('Add dish: Hummus').click();
    expect(component.dishes.length).toBe(1);
    expect(component.dishQuantity('Hummus')).toBe(2);
    component.changeQuantity(0, -1);
    component.changeQuantity(0, -1);
    expect(component.dishQuantity('Hummus')).toBe(1);
    component.addDish('Unknown dish');
    component.selectTable('Table 99');
    expect(component.dishes.length).toBe(1);
    expect(component.form.controls.table.value).toBe('');
  });

  it('allows removing the final dish and blocks submission until another is selected', () => {
    button('Terrace').click();
    button('Add dish: Hummus').click();
    fixture.detectChanges();
    button('Remove this dish: Hummus').click();
    component.send();
    fixture.detectChanges();
    expect(component.totalQuantity).toBe(0);
    expect(fixture.nativeElement.textContent).toContain('No dishes added yet');
    expect(createOrder).not.toHaveBeenCalled();
  });

  it('keeps the order after an error and permits retrying', () => {
    component.selectTable('Table 2');
    component.addDish('Hummus');
    component.send();
    response.error({ error: { message: 'Kitchen unavailable' } });
    expect(component.isSending()).toBe(false);
    expect(component.errorMessage()).toBe('Kitchen unavailable');
    expect(component.dishQuantity('Hummus')).toBe(1);
    response = new Subject<OrderTicket>();
    component.send();
    expect(createOrder).toHaveBeenCalledTimes(2);
    expect(component.errorMessage()).toBe('');
    expect(navigateByUrl).not.toHaveBeenCalled();
  });

  it('resets the order and returns to the kitchen board only after success', () => {
    const emitted = vi.fn();
    component.created.subscribe(emitted);
    component.selectTable('Table 2');
    component.addDish('Hummus');
    component.send();
    expect(navigateByUrl).not.toHaveBeenCalled();
    const saved: OrderTicket = {
      id: 1,
      ordernum: '#1',
      table: 'Table 2',
      dishes: [{ name: 'Hummus', quantity: 1, unitPrice: null }],
      orderstatus: 'Received',
      readytime: '',
      total: null,
      createdAt: null,
      readyAt: null,
    };
    response.next(saved);
    response.complete();
    expect(emitted).toHaveBeenCalledWith(saved);
    expect(navigateByUrl).toHaveBeenCalledWith('/layout/dashboard');
    expect(component.dishes.length).toBe(0);
    expect(component.form.controls.table.value).toBe('');
    expect(component.isSending()).toBe(false);
  });

  it('translates the quick-order controls without changing submitted dish names', () => {
    TestBed.inject(LanguageService).toggle();
    fixture.detectChanges();
    button('طاولة 2').click();
    button('أضف طبقًا: حمّص').click();
    fixture.detectChanges();
    expect(document.documentElement.dir).toBe('rtl');
    expect(fixture.nativeElement.textContent).toContain('ملخص الطلب');
    component.send();
    expect(createOrder).toHaveBeenCalledWith({
      table: 'Table 2',
      dishes: [{ name: 'Hummus', quantity: 1 }],
    });
  });
});
