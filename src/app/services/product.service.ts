import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { Product } from '../models/product.model';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class ProductService {
  private readonly apiUrl = `${environment.apiUrl}/products`;

  constructor(private http: HttpClient) {}

  getProducts(category?: string, searchTerm?: string): Observable<Product[]> {
    let params = new HttpParams();
    if (category) {
      params = params.set('category', category);
    }
    if (searchTerm) {
      params = params.set('q', searchTerm);
    }
    return this.http.get<Product[]>(this.apiUrl, { params }).pipe(
      catchError(error => throwError(() => new Error(error.message || 'Failed to load products')))
    );
  }

  getProductById(id: number): Observable<Product> {
    return this.http.get<Product>(`${this.apiUrl}/${id}`).pipe(
      catchError(error => throwError(() => new Error(error.message || 'Failed to load product')))
    );
  }

  getCategories(): Observable<Product[]> {
    return this.http.get<Product[]>(this.apiUrl).pipe(
      catchError(error => throwError(() => new Error(error.message || 'Failed to load categories')))
    );
  }
}
