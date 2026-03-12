import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, throwError } from 'rxjs';
import { map, catchError, tap, switchMap } from 'rxjs/operators';
import { User, LoginRequest, RegisterRequest } from '../models/user.model';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly apiUrl = `${environment.apiUrl}/users`;
  private currentUserSubject = new BehaviorSubject<User | null>(this.getStoredUser());
  currentUser$ = this.currentUserSubject.asObservable();

  constructor(private http: HttpClient) {}

  get isLoggedIn(): boolean {
    return !!this.getToken();
  }

  get currentUser(): User | null {
    return this.currentUserSubject.value;
  }

  login(credentials: LoginRequest): Observable<User> {
    return this.http.get<User[]>(this.apiUrl, {
      params: { email: credentials.email, password: credentials.password }
    }).pipe(
      map(users => {
        if (users.length === 0) {
          throw new Error('Invalid email or password');
        }
        const user = users[0];
        this.setSession(user);
        return user;
      }),
      catchError(error => {
        return throwError(() => new Error(error.message || 'Login failed'));
      })
    );
  }

  register(data: RegisterRequest): Observable<User> {
    return this.http.get<User[]>(this.apiUrl, { params: { email: data.email } }).pipe(
      map(existingUsers => {
        if (existingUsers.length > 0) {
          throw new Error('Email already exists');
        }
        return data;
      }),
      switchMap(validData => this.http.post<User>(this.apiUrl, validData)),
      tap(user => this.setSession(user)),
      catchError(error => throwError(() => new Error(error.message || 'Registration failed')))
    );
  }

  logout(): void {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('current_user');
    this.currentUserSubject.next(null);
  }

  getToken(): string | null {
    return localStorage.getItem('auth_token');
  }

  updateProfile(userId: number, data: Partial<User>): Observable<User> {
    return this.http.patch<User>(`${this.apiUrl}/${userId}`, data).pipe(
      tap(updatedUser => {
        localStorage.setItem('current_user', JSON.stringify(updatedUser));
        this.currentUserSubject.next(updatedUser);
      }),
      catchError(error => throwError(() => new Error(error.message || 'Profile update failed')))
    );
  }

  private setSession(user: User): void {
    const token = this.generateToken(user);
    localStorage.setItem('auth_token', token);
    localStorage.setItem('current_user', JSON.stringify(user));
    this.currentUserSubject.next(user);
  }

  private generateToken(user: User): string {
    return btoa(JSON.stringify({ userId: user.id, email: user.email, timestamp: Date.now() }));
  }

  private getStoredUser(): User | null {
    const userJson = localStorage.getItem('current_user');
    if (userJson) {
      try {
        return JSON.parse(userJson) as User;
      } catch {
        return null;
      }
    }
    return null;
  }
}
