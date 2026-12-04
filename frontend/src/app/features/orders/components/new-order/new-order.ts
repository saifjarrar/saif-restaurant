import { Component, inject, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { OrderService } from '../../services/order.service';
import { OrderTicket } from '../../models/order.model';
import { Router } from '@angular/router';
import { TranslatePipe } from '../../../../i18n/translate.pipe';
import { finalize } from 'rxjs';
@Component({
  selector: 'app-new-order',
  imports: [TranslatePipe, ReactiveFormsModule],
  templateUrl: './new-order.html',
  styleUrl: './new-order.css',
})
export class NewOrder {
  private fb = inject(FormBuilder);
  private orderService = inject(OrderService);
  router = inject(Router);

  created = output<OrderTicket>();

  isSending = signal(false);
  errorMessage = signal('');
  readonly tables = [...Array.from({ length: 8 }, (_, i) => `Table ${i + 1}`), 'Terrace'];
  readonly dishGroups = [
    {
      label: 'Popular dishes',
      dishes: ['Hummus', 'Chicken Shawarma', 'Mansaf', 'Falafel', 'Knafeh', 'Mint lemonade'],
    },
    { label: 'Starters', dishes: ['Hummus', 'Falafel', 'Fattoush Salad', 'Mutabbal', 'Kibbeh'] },
    {
      label: 'Mains',
      dishes: ['Chicken Shawarma', 'Beef Kofta', 'Mansaf', 'Lamb Tagine', 'Beef Burger'],
    },
    {
      label: 'Grills',
      dishes: [
        'Grilled Chicken',
        'Grilled Salmon',
        'Grilled sea bass',
        'Shish Tawook',
        'Grilled Lamb Chops',
      ],
    },
    { label: 'Desserts', dishes: ['Knafeh', 'Baklava', 'Chocolate Mousse', 'Rice Pudding'] },
    {
      label: 'Drinks',
      dishes: [
        'Mint lemonade',
        'Pomegranate Juice',
        'Turkish Coffee',
        'Arabic Tea',
        'Rose Water Lemonade',
      ],
    },
  ];
  readonly selectedCategory = signal('Popular dishes');

  form = this.fb.nonNullable.group({
    table: ['', Validators.required],
    dishes: this.fb.array<ReturnType<NewOrder['createDishGroup']>>([], Validators.required),
  });

  createDishGroup(name = '') {
    return this.fb.nonNullable.group({
      name: [name, Validators.required],
      quantity: [1, [Validators.required, Validators.min(1)]],
    });
  }

  get dishes() {
    return this.form.controls.dishes;
  }

  get visibleDishes(): string[] {
    return this.dishGroups.find((group) => group.label === this.selectedCategory())?.dishes ?? [];
  }

  get totalQuantity(): number {
    return this.dishes.controls.reduce((total, row) => total + row.controls.quantity.value, 0);
  }

  selectTable(table: string): void {
    if (this.isSending() || !this.tables.includes(table)) return;
    this.form.controls.table.setValue(table);
    this.form.controls.table.markAsTouched();
    this.errorMessage.set('');
  }

  dishQuantity(name: string): number {
    return (
      this.dishes.controls.find((row) => row.controls.name.value === name)?.controls.quantity
        .value ?? 0
    );
  }

  addDish(name = ''): void {
    if (this.isSending() || !this.dishGroups.some((group) => group.dishes.includes(name))) return;

    const index = this.dishes.controls.findIndex((row) => row.controls.name.value === name);
    if (index >= 0) {
      this.changeQuantity(index, 1);
    } else {
      this.dishes.push(this.createDishGroup(name));
    }
    this.errorMessage.set('');
  }

  changeQuantity(index: number, change: -1 | 1): void {
    if (this.isSending()) return;
    const row = this.dishes.controls[index];
    if (!row) return;
    const quantity = row.controls.quantity.value + change;
    if (quantity >= 1) row.controls.quantity.setValue(quantity);
  }

  removeDish(index: number): void {
    if (this.isSending() || !this.dishes.controls[index]) return;
    this.dishes.removeAt(index);
  }

  send(): void {
    if (this.isSending()) return;

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.errorMessage.set(
        !this.form.controls.table.value
          ? 'Please choose a table.'
          : 'Please add at least one dish.',
      );
      return;
    }

    const request = this.form.getRawValue();

    this.isSending.set(true);
    this.errorMessage.set('');

    this.orderService
      .createOrder(request)
      .pipe(finalize(() => this.isSending.set(false)))
      .subscribe({
        next: (order) => {
          this.created.emit(order);
          this.resetForm();
          this.onDashboard();
        },
        error: (error) => {
          this.errorMessage.set(error.error?.message ?? 'Something went wrong. Please try again.');
        },
      });
  }

  private resetForm() {
    this.dishes.clear();
    this.form.reset({ table: '' });
    this.selectedCategory.set('Popular dishes');
  }
  onDashboard() {
    this.router.navigateByUrl('/layout/dashboard');
  }
}
