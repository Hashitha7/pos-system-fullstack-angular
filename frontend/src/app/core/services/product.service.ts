import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

const API_URL = 'http://localhost:3000/api';

@Injectable({ providedIn: 'root' })
export class ProductService {
  private apiUrl = `${API_URL}/products`;

  constructor(private http: HttpClient) {}

  getProducts(params?: { search?: string; category_id?: number; low_stock?: boolean }): Observable<any> {
    let httpParams = new HttpParams();
    if (params?.search) httpParams = httpParams.set('search', params.search);
    if (params?.category_id) httpParams = httpParams.set('category_id', params.category_id.toString());
    if (params?.low_stock) httpParams = httpParams.set('low_stock', 'true');
    return this.http.get(this.apiUrl, { params: httpParams });
  }

  getProduct(id: number | string): Observable<any> {
    return this.http.get(`${this.apiUrl}/${id}`);
  }

  createProduct(product: any): Observable<any> {
    return this.http.post(this.apiUrl, product);
  }

  updateProduct(id: number, product: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/${id}`, product);
  }

  deleteProduct(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`);
  }

  updateStock(id: number, quantity: number, operation: 'add' | 'subtract' | 'set'): Observable<any> {
    return this.http.patch(`${this.apiUrl}/${id}/stock`, { quantity, operation });
  }
}
