import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, throwError } from 'rxjs';
import { map, catchError, tap, switchMap } from 'rxjs/operators';
import { CartItem } from '../models/cart.model';
import { AuthService } from './auth.service';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class CartService {
  private readonly apiUrl = `${environment.apiUrl}/cart`;
  private cartCountSubject = new BehaviorSubject<number>(0);
  cartCount$ = this.cartCountSubject.asObservable();

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {
    this.refreshCartCount();
  }

  getCartItems(): Observable<CartItem[]> {
    const user = this.authService.currentUser;
    if (!user) {
      return throwError(() => new Error('User not authenticated'));
    }
    return this.http.get<CartItem[]>(this.apiUrl, {
      params: { userId: user.id.toString() }
    }).pipe(
      tap(items => this.cartCountSubject.next(items.reduce((sum, item) => sum + item.quantity, 0))),
      catchError(error => throwError(() => new Error(error.message || 'Failed to load cart')))
    );
  }

  addToCart(item: Omit<CartItem, 'id'>): Observable<CartItem> {
    return this.getCartItems().pipe(
      switchMap(existingItems => {
        const existing = existingItems.find(
          i => i.productId === item.productId && i.userId === item.userId
        );
        if (existing) {
          return this.updateQuantity(existing.id, existing.quantity + item.quantity);
        }
        return this.http.post<CartItem>(this.apiUrl, item);
      }),
      tap(() => this.refreshCartCount()),
      catchError(error => throwError(() => new Error(error.message || 'Failed to add to cart')))
    );
  }

  updateQuantity(cartItemId: number, quantity: number): Observable<CartItem> {
    return this.http.patch<CartItem>(`${this.apiUrl}/${cartItemId}`, { quantity }).pipe(
      tap(() => this.refreshCartCount()),
      catchError(error => throwError(() => new Error(error.message || 'Failed to update cart')))
    );
  }

  removeFromCart(cartItemId: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${cartItemId}`).pipe(
      tap(() => this.refreshCartCount()),
      catchError(error => throwError(() => new Error(error.message || 'Failed to remove item')))
    );
  }

  clearCart(): Observable<void> {
    const user = this.authService.currentUser;
    if (!user) {
      return throwError(() => new Error('User not authenticated'));
    }
    return this.getCartItems().pipe(
      switchMap(items => {
        const deleteRequests = items.map(item =>
          this.http.delete<void>(`${this.apiUrl}/${item.id}`)
        );
        if (deleteRequests.length === 0) {
          return new Observable<void>(observer => {
            observer.next();
            observer.complete();
          });
        }
        return new Observable<void>(observer => {
          let completed = 0;
          deleteRequests.forEach(req => {
            req.subscribe({
              next: () => {
                completed++;
                if (completed === deleteRequests.length) {
                  this.cartCountSubject.next(0);
                  observer.next();
                  observer.complete();
                }
              },
              error: err => observer.error(err)
            });
          });
        });
      }),
      catchError(error => throwError(() => new Error(error.message || 'Failed to clear cart')))
    );
  }

  private refreshCartCount(): void {
    const user = this.authService.currentUser;
    if (!user) {
      this.cartCountSubject.next(0);
      return;
    }
    this.http.get<CartItem[]>(this.apiUrl, {
      params: { userId: user.id.toString() }
    }).subscribe({
      next: items => this.cartCountSubject.next(items.reduce((sum, item) => sum + item.quantity, 0)),
      error: () => this.cartCountSubject.next(0)
    });
  }
}
