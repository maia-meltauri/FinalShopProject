import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { Order } from '../models/order.model';
import { AuthService } from './auth.service';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class OrderService {
  private readonly apiUrl = `${environment.apiUrl}/orders`;

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {}

  getOrders(): Observable<Order[]> {
    const user = this.authService.currentUser;
    if (!user) {
      return throwError(() => new Error('User not authenticated'));
    }
    return this.http.get<Order[]>(this.apiUrl, {
      params: { userId: user.id.toString() }
    }).pipe(
      catchError(error => throwError(() => new Error(error.message || 'Failed to load orders')))
    );
  }

  createOrder(order: Omit<Order, 'id'>): Observable<Order> {
    return this.http.post<Order>(this.apiUrl, order).pipe(
      catchError(error => throwError(() => new Error(error.message || 'Failed to create order')))
    );
  }
}
