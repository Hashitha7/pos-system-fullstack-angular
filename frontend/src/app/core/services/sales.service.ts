import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

const API_URL = 'http://localhost:3000/api';

@Injectable({ providedIn: 'root' })
export class SalesService {
  private apiUrl = `${API_URL}/sales`;

  constructor(private http: HttpClient) {}

  getSales(params?: any): Observable<any> {
    let httpParams = new HttpParams();
    if (params) {
      Object.entries(params).forEach(([k, v]) => {
        if (v) httpParams = httpParams.set(k, String(v));
      });
    }
    return this.http.get(this.apiUrl, { params: httpParams });
  }

  getSale(id: number | string): Observable<any> {
    return this.http.get(`${this.apiUrl}/${id}`);
  }

  createSale(sale: any): Observable<any> {
    return this.http.post(this.apiUrl, sale);
  }
}
