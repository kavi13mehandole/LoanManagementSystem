
import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { finalize } from 'rxjs';
import { environment } from '../../../../environments/environment';

interface LoanProduct {
  loanProductId: number;
  productName: string;
  minLoanAmount: number;
  maxLoanAmount: number;
  annualInterestRate: number;
  minTenureMonths: number;
  maxTenureMonths: number;
  isActive: boolean;
}

interface LoanProductForm {
  productName: string;
  minLoanAmount: number;
  maxLoanAmount: number;
  annualInterestRate: number;
  minTenureMonths: number;
  maxTenureMonths: number;
}

@Component({
  selector: 'app-loan-products',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './loan-products.html',
  styleUrl: './loan-products.scss'
})
export class LoanProducts implements OnInit {
  private http = inject(HttpClient);
  private cdr = inject(ChangeDetectorRef);

  private apiUrl = `${environment.apiUrl}/business/loan-products`;

  products: LoanProduct[] = [];

  isLoading = false;
  isSaving = false;
  isEditMode = false;
  editingProductId: number | null = null;

  errorMessage = '';
  successMessage = '';

  form: LoanProductForm = this.getEmptyForm();

  ngOnInit(): void {
    this.loadProducts();
  }

  getEmptyForm(): LoanProductForm {
    return {
      productName: '',
      minLoanAmount: 0,
      maxLoanAmount: 0,
      annualInterestRate: 0,
      minTenureMonths: 1,
      maxTenureMonths: 12
    };
  }

  loadProducts(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.http.get<LoanProduct[]>(this.apiUrl)
      .pipe(
        finalize(() => {
          this.isLoading = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: (response) => {
          this.products = response;
        },
        error: (error) => {
          this.errorMessage =
            error.error?.message || 'Unable to load loan products.';
        }
      });
  }

  saveProduct(): void {
    this.errorMessage = '';
    this.successMessage = '';

    if (this.form.minLoanAmount > this.form.maxLoanAmount) {
      this.errorMessage = 'Minimum loan amount cannot exceed maximum loan amount.';
      return;
    }

    if (this.form.minTenureMonths > this.form.maxTenureMonths) {
      this.errorMessage = 'Minimum tenure cannot exceed maximum tenure.';
      return;
    }

    this.isSaving = true;

    const request = this.isEditMode && this.editingProductId
      ? this.http.put(
          `${this.apiUrl}/${this.editingProductId}`,
          this.form
        )
      : this.http.post(this.apiUrl, this.form);

    request
      .pipe(
        finalize(() => {
          this.isSaving = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: () => {
          this.successMessage = this.isEditMode
            ? 'Loan product updated successfully.'
            : 'Loan product created successfully.';

          this.resetForm();
          this.loadProducts();
        },
        error: (error) => {
          this.errorMessage =
            error.error?.message || 'Unable to save loan product.';
        }
      });
  }

  editProduct(product: LoanProduct): void {
    this.isEditMode = true;
    this.editingProductId = product.loanProductId;

    this.form = {
      productName: product.productName,
      minLoanAmount: product.minLoanAmount,
      maxLoanAmount: product.maxLoanAmount,
      annualInterestRate: product.annualInterestRate,
      minTenureMonths: product.minTenureMonths,
      maxTenureMonths: product.maxTenureMonths
    };

    this.successMessage = '';
    this.errorMessage = '';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  deactivateProduct(product: LoanProduct): void {
    if (!confirm(`Deactivate "${product.productName}"?`)) {
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';

    this.http.patch(
      `${this.apiUrl}/${product.loanProductId}/deactivate`,
      {}
    ).subscribe({
      next: () => {
        this.successMessage = 'Loan product deactivated successfully.';
        this.loadProducts();
      },
      error: (error) => {
        this.errorMessage =
          error.error?.message || 'Unable to deactivate loan product.';
      }
    });
  }

  resetForm(): void {
    this.form = this.getEmptyForm();
    this.isEditMode = false;
    this.editingProductId = null;
  }
}
