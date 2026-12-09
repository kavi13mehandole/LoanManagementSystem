
import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin, of } from 'rxjs';
import { catchError, finalize } from 'rxjs/operators';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { AuthService } from '../../../services/auth';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-customer-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss'
})
export class Dashboard implements OnInit {
  private http = inject(HttpClient);
  private authService = inject(AuthService);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  private apiUrl = environment.apiUrl;

  products: any[] = [];
  applications: any[] = [];
  loans: any[] = [];
  payments: any[] = [];

  // EMI Schedule Dialog
  selectedLoan: any = null;
  schedules: any[] = [];
  isScheduleLoading = false;
  scheduleError = '';

  selectedProductId: number | null = null;
  requestedAmount: number | null = null;
  requestedTenureMonths: number | null = null;

  isLoading = true;
  isSubmitting = false;

  errorMessage = '';
  successMessage = '';

  isPaymentSubmitting = false;
  paymentMessage = '';

  ngOnInit(): void {
    this.loadDashboard();
  }

  loadDashboard(): void {
    this.isLoading = true;
    this.errorMessage = '';

    forkJoin({
      products: this.http.get<any[]>(
        `${this.apiUrl}/customer/loan-products`
      ).pipe(
        catchError(() => {
          this.errorMessage += ' Loan products API failed.';
          return of([]);
        })
      ),

      applications: this.http.get<any[]>(
        `${this.apiUrl}/customer/loan-applications`
      ).pipe(
        catchError(() => {
          this.errorMessage += ' Applications API failed.';
          return of([]);
        })
      ),

      loans: this.http.get<any[]>(
        `${this.apiUrl}/customer/loans`
      ).pipe(
        catchError(() => {
          this.errorMessage += ' Loans API failed.';
          return of([]);
        })
      ),

      payments: this.http.get<any[]>(
        `${this.apiUrl}/customer/payments`
      ).pipe(
        catchError(() => {
          this.errorMessage += ' Payments API failed.';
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
          this.products = result.products;
          this.applications = result.applications;
          this.loans = result.loans;
          this.payments = result.payments;
        },
        error: () => {
          this.errorMessage = 'Unable to load dashboard.';
        }
      });
  }

  // Open EMI Schedule Dialog
  openScheduleModal(loan: any): void {
    this.selectedLoan = loan;
    this.schedules = [];
    this.scheduleError = '';
    this.isScheduleLoading = true;

    this.http.get<any[]>(
      `${this.apiUrl}/customer/loans/${loan.loanId}/schedules`
    )
      .pipe(
        finalize(() => {
          this.isScheduleLoading = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: result => {
          this.schedules = result;
        },
        error: error => {
          this.scheduleError =
            error.error?.message || 'Unable to load EMI schedule.';
        }
      });
  }

  // Close EMI Schedule Dialog
  closeScheduleModal(): void {
    this.selectedLoan = null;
    this.schedules = [];
    this.scheduleError = '';
  }

  get selectedProduct(): any {
    return this.products.find(
      p => p.loanProductId === Number(this.selectedProductId)
    ) || null;
  }

  applyForLoan(): void {
    this.errorMessage = '';
    this.successMessage = '';

    const product = this.selectedProduct;

    if (!product) {
      this.errorMessage = 'Please select a loan product.';
      return;
    }

    if (
      this.requestedAmount === null ||
      this.requestedAmount < product.minLoanAmount ||
      this.requestedAmount > product.maxLoanAmount
    ) {
      this.errorMessage =
        `Loan amount must be between ${product.minLoanAmount} and ${product.maxLoanAmount}.`;
      return;
    }

    if (
      this.requestedTenureMonths === null ||
      this.requestedTenureMonths < product.minTenureMonths ||
      this.requestedTenureMonths > product.maxTenureMonths
    ) {
      this.errorMessage =
        `Tenure must be between ${product.minTenureMonths} and ${product.maxTenureMonths} months.`;
      return;
    }

    const request = {
      loanProductId: Number(this.selectedProductId),
      requestedAmount: this.requestedAmount,
      requestedTenureMonths: this.requestedTenureMonths
    };

    this.isSubmitting = true;

    this.http.post(
      `${this.apiUrl}/customer/loan-applications`,
      request
    )
      .pipe(
        finalize(() => {
          this.isSubmitting = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: () => {
          this.successMessage =
            'Loan application submitted successfully. Status: Pending.';

          this.selectedProductId = null;
          this.requestedAmount = null;
          this.requestedTenureMonths = null;

          this.loadDashboard();
        },
        error: error => {
          this.errorMessage =
            error.error?.message || 'Unable to submit loan application.';
        }
      });
  }

  initiatePayment(schedule: any): void {

    if (this.isPaymentSubmitting) {
      return;
    }

    this.scheduleError = '';
    this.paymentMessage = '';
    this.isPaymentSubmitting = true;

    const request = {
      scheduleId: schedule.scheduleId,
      paymentMethod: 'UPI'
    };

    this.http.post<any>(
      `${this.apiUrl}/customer/payments`,
      request
    )
      .pipe(
        finalize(() => {
          this.isPaymentSubmitting = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: () => {
          this.paymentMessage =
            'Payment initiated successfully. Waiting for business verification.';

          // Refresh payment history
          this.http.get<any[]>(
            `${this.apiUrl}/customer/payments`
          ).subscribe({
            next: result => {
              this.payments = result;
              this.cdr.detectChanges();
            }
          });
        },

        error: error => {
          this.scheduleError =
            error.error?.message || 'Unable to initiate payment.';
        }
      });
  }

  hasPendingPayment(schedule: any): boolean {
    return this.payments.some(
      p =>
        p.scheduleId === schedule.scheduleId &&
        p.paymentStatus === 'PendingVerification'
    );
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}
