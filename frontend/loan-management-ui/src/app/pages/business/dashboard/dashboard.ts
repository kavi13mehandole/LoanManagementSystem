
import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { forkJoin, of } from 'rxjs';
import { catchError, finalize } from 'rxjs/operators';
import { HttpClient } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../services/auth';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-business-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss'
})
export class Dashboard implements OnInit {

  private http = inject(HttpClient);
  private authService = inject(AuthService);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  private apiUrl = environment.apiUrl;

  summary: any = null;
  loans: any[] = [];
  customers: any[] = [];
  loanProducts: any[] = [];
  applications: any[] = [];

  // Payment Verification
  pendingPayments: any[] = [];
  processingPaymentId: number | null = null;

  isLoading = true;
  errorMessage = '';
  successMessage = '';

  processingApplicationId: number | null = null;

  ngOnInit(): void {
    this.loadDashboard();
  }

  loadDashboard(): void {

    this.isLoading = true;
    this.errorMessage = '';

    forkJoin({

      summary: this.http.get<any>(
        `${this.apiUrl}/business/dashboard/summary`
      ).pipe(
        catchError(() => {
          this.errorMessage += ' Summary API failed.';
          return of(null);
        })
      ),

      loans: this.http.get<any[]>(
        `${this.apiUrl}/business/dashboard/loans`
      ).pipe(
        catchError(() => {
          this.errorMessage += ' Loans API failed.';
          return of([]);
        })
      ),

      customers: this.http.get<any[]>(
        `${this.apiUrl}/business/dashboard/customers`
      ).pipe(
        catchError(() => {
          this.errorMessage += ' Customers API failed.';
          return of([]);
        })
      ),

      loanProducts: this.http.get<any[]>(
        `${this.apiUrl}/business/loan-products`
      ).pipe(
        catchError(() => {
          this.errorMessage += ' Loan Products API failed.';
          return of([]);
        })
      ),

      applications: this.http.get<any[]>(
        `${this.apiUrl}/business/loan-applications`
      ).pipe(
        catchError(() => {
          this.errorMessage += ' Loan Applications API failed.';
          return of([]);
        })
      ),

      pendingPayments: this.http.get<any[]>(
        `${this.apiUrl}/business/payments/pending`
      ).pipe(
        catchError(() => {
          this.errorMessage += ' Pending Payments API failed.';
          return of([]);
        })
      )

    })
    .pipe(
      finalize(() => {
        this.isLoading = false;
        this.cdr.detectChanges();
      })
    )
    .subscribe({

      next: result => {

        this.summary = result.summary;
        this.loans = result.loans;
        this.customers = result.customers;
        this.loanProducts = result.loanProducts;
        this.applications = result.applications;
        this.pendingPayments = result.pendingPayments;

      },

      error: () => {
        this.errorMessage = 'Unable to load dashboard.';
      }

    });
  }

  reviewApplication(application: any, status: 'Approved' | 'Rejected'): void {

    if (this.processingApplicationId !== null) {
      return;
    }

    this.processingApplicationId = application.applicationId;
    this.errorMessage = '';
    this.successMessage = '';

    const request = {
      status: status,
      remarks: status === 'Approved'
        ? 'Application approved by business.'
        : 'Application rejected by business.'
    };

    this.http.put(
      `${this.apiUrl}/business/loan-applications/${application.applicationId}/review`,
      request
    )
    .pipe(
      finalize(() => {
        this.processingApplicationId = null;
        this.cdr.detectChanges();
      })
    )
    .subscribe({

      next: () => {
        this.successMessage =
          `Application ${status.toLowerCase()} successfully.`;

        this.loadDashboard();
      },

      error: error => {
        this.errorMessage =
          error.error?.message || 'Unable to review application.';
      }

    });
  }

  createLoan(application: any): void {

    if (this.processingApplicationId !== null) {
      return;
    }

    this.processingApplicationId = application.applicationId;
    this.errorMessage = '';
    this.successMessage = '';

    this.http.post(
      `${this.apiUrl}/business/loan-applications/${application.applicationId}/create-loan`,
      {}
    )
    .pipe(
      finalize(() => {
        this.processingApplicationId = null;
        this.cdr.detectChanges();
      })
    )
    .subscribe({

      next: () => {
        this.successMessage =
          'Loan created successfully with EMI repayment schedule.';

        this.loadDashboard();
      },

      error: error => {
        this.errorMessage =
          error.error?.message || 'Unable to create loan.';
      }

    });
  }

  // Confirm that Business received the payment
  confirmPayment(payment: any): void {

    if (this.processingPaymentId !== null) {
      return;
    }

    this.processingPaymentId = payment.paymentId;
    this.errorMessage = '';
    this.successMessage = '';

    this.http.put(
      `${this.apiUrl}/business/payments/${payment.paymentId}/confirm`,
      {}
    )
    .pipe(
      finalize(() => {
        this.processingPaymentId = null;
        this.cdr.detectChanges();
      })
    )
    .subscribe({

      next: () => {
        this.successMessage =
          `Payment ${payment.transactionReference} confirmed successfully.`;

        this.loadDashboard();
      },

      error: error => {
        this.errorMessage =
          error.error?.message || 'Unable to confirm payment.';
      }

    });
  }

  // Reject payment
  rejectPayment(payment: any): void {

    if (this.processingPaymentId !== null) {
      return;
    }

    this.processingPaymentId = payment.paymentId;
    this.errorMessage = '';
    this.successMessage = '';

    this.http.put(
      `${this.apiUrl}/business/payments/${payment.paymentId}/reject`,
      {}
    )
    .pipe(
      finalize(() => {
        this.processingPaymentId = null;
        this.cdr.detectChanges();
      })
    )
    .subscribe({

      next: () => {
        this.successMessage =
          `Payment ${payment.transactionReference} rejected successfully.`;

        this.loadDashboard();
      },

      error: error => {
        this.errorMessage =
          error.error?.message || 'Unable to reject payment.';
      }

    });
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}
