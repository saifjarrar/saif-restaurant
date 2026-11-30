import { API_URL } from '../../config/api-url';
import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import {
  CreateOrderRequest,
  OrderTicket,
} from '../../features/orders/models/order.model';

export type {
  CreateOrderDish,
  CreateOrderRequest,
  OrderData,
  OrderDish,
  OrderTicket,
} from '../../features/orders/models/order.model';

export interface RestaurantInfo {
  title: string;
  value: string;
  describe: string;
  change?: string;
  color: string;
}

export interface Reservation {
  name: string;
  time: string;
  guests: number;
  table: string;
}

export interface MostOrdered {
  name: string;
  quantity: number;
}

export interface DashboardData {
  restaurantinfo: RestaurantInfo[];
  ordertickets: OrderTicket[];
  tonightreservations: Reservation[];
  mostordered: MostOrdered[];
}

export interface CreateReservationRequest {
  name: string;
  phone: string;
  date: string;
  guests: number;
  seating: string;
}

@Injectable({
  providedIn: 'root',
})
export class DashboardService {
  private http = inject(HttpClient);
  private baseUrl = `${API_URL}/Dashboard`;

  getDashboard(): Observable<DashboardData> {
    return this.http.get<DashboardData>(this.baseUrl);
  }

  advanceOrderStatus(orderId: number): Observable<OrderTicket> {
    return this.http.put<OrderTicket>(`${this.baseUrl}/orders/${orderId}/advance`, {});
  }

  createOrder(order: CreateOrderRequest): Observable<OrderTicket> {
    return this.http.post<OrderTicket>(`${this.baseUrl}/orders`, order);
  }

  createReservation(reservation: CreateReservationRequest): Observable<Reservation> {
    return this.http.post<Reservation>(`${this.baseUrl}/reservations`, reservation);
  }

  cancelOrder(orderId: number): Observable<OrderTicket> {
    return this.http.put<OrderTicket>(`${this.baseUrl}/orders/${orderId}/cancel`, {});
  }
}
