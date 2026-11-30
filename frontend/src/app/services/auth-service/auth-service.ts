import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_URL } from '../../config/api-url';

// شكل الرد الفعلي من الباك إند عندك (ApiResponse مع LoginResponseDto جواته)
export interface LoginResult {
  email: string;
  token: string;
  role: string;
  expiersAt: string; // الاسم مكتوب هيك بالباك إند (ExpiersAt)، فبيوصل هيك
}
export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  status: number;
  isSuccess: boolean;
  errors: string[];
  result: LoginResult | null;
}

export interface SignupRequest {
  email: string;
  password: string;
}

export interface SignupResponse {
  isSuccess?: boolean;
  result?: unknown;
  errors?: string[];
  message?: string;
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly http = inject(HttpClient);

  login(credentials: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${API_URL}/Auth/login`, credentials);
  }

  signup(credentials: SignupRequest): Observable<SignupResponse> {
    return this.http.post<SignupResponse>(`${API_URL}/Auth/register`, credentials);
  }
  // يحفظ التوكن والدور بعد تسجيل الدخول
  saveSession(token: string, role: string) {
    localStorage.setItem('token', token);
    localStorage.setItem('role', role);
  }

  get token(): string | null {
    return localStorage.getItem('token');
  }

  get role(): string | null {
    return localStorage.getItem('role');
  }

  // هل في مستخدم مسجّل دخول؟
  isLoggedIn(): boolean {
    return this.token !== null;
  }

  // هل هو أدمن؟
  isAdmin(): boolean {
    return this.role === 'Admin';
  }

  // تسجيل الخروج: امسح كل شي
  logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('role');
  }
}
