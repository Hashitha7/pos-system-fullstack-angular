import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

const API_URL = 'http://localhost:3000/api';

@Injectable({ providedIn: 'root' })
export class CustomerService {
  private apiUrl = `${API_URL}/customers`;
  constructor(private http: HttpClient) {}

  getCustomers(search?: string): Observable<any> {
    let params = new HttpParams();
    if (search) params = params.set('search', search);
    return this.http.get(this.apiUrl, { params });
  }

  getCustomer(id: number): Observable<any> {
    return this.http.get(`${this.apiUrl}/${id}`);
  }

  createCustomer(customer: any): Observable<any> {
    return this.http.post(this.apiUrl, customer);
  }

  updateCustomer(id: number, customer: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/${id}`, customer);
  }

  deleteCustomer(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`);
  }
}

@Injectable({ providedIn: 'root' })
export class CategoryService {
  private apiUrl = `${API_URL}/categories`;
  constructor(private http: HttpClient) {}

  getCategories(): Observable<any> {
    return this.http.get(this.apiUrl);
  }

  createCategory(cat: any): Observable<any> {
    return this.http.post(this.apiUrl, cat);
  }

  updateCategory(id: number, cat: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/${id}`, cat);
  }

  deleteCategory(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`);
  }
}

@Injectable({ providedIn: 'root' })
export class ReportsService {
  private apiUrl = `${API_URL}/reports`;
  constructor(private http: HttpClient) {}

  getDashboardStats(): Observable<any> {
    return this.http.get(`${this.apiUrl}/dashboard`);
  }

  getSalesReport(params?: any): Observable<any> {
    let httpParams = new HttpParams();
    if (params) Object.entries(params).forEach(([k, v]) => { if (v) httpParams = httpParams.set(k, String(v)); });
    return this.http.get(`${this.apiUrl}/sales`, { params: httpParams });
  }

  getLowStockReport(): Observable<any> {
    return this.http.get(`${this.apiUrl}/low-stock`);
  }
}

@Injectable({ providedIn: 'root' })
export class SettingsService {
  private apiUrl = `${API_URL}/settings`;
  constructor(private http: HttpClient) {}

  getSettings(): Observable<any> {
    return this.http.get(this.apiUrl);
  }

  updateSettings(settings: any): Observable<any> {
    return this.http.put(this.apiUrl, settings);
  }

  getUsers(): Observable<any> {
    return this.http.get(`${this.apiUrl}/users`);
  }

  createUser(user: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/users`, user);
  }

  toggleUser(id: number): Observable<any> {
    return this.http.patch(`${this.apiUrl}/users/${id}/toggle`, {});
  }
}
