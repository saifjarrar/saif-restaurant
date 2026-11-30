import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { API_URL } from '../../../config/api-url';
import {
  CreateOrderRequest,
  OrderData,
  OrderTicket,
} from '../models/order.model';

@Injectable({
  providedIn: 'root',
})
export class OrderService {
  private readonly http = inject(HttpClient);

  private readonly baseUrl = `${API_URL}/Dashboard`;

  getOrders(): Observable<OrderData> {
    return this.http.get<OrderData>(this.baseUrl);
  }

  createOrder(orderRequest: CreateOrderRequest): Observable<OrderTicket> {
    return this.http.post<OrderTicket>(
      `${this.baseUrl}/orders`,
      orderRequest
    );
  }

  advanceOrderStatus(orderId: number): Observable<OrderTicket> {
    return this.http.put<OrderTicket>(
      `${this.baseUrl}/orders/${orderId}/advance`,
      {}
    );
  }

  cancelOrder(orderId: number): Observable<OrderTicket> {
    return this.http.put<OrderTicket>(
      `${this.baseUrl}/orders/${orderId}/cancel`,
      {}
    );
  }
}
