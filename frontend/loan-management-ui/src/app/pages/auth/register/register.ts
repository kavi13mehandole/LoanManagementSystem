
import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../services/auth';
import {
  RegisterBusinessRequest,
  RegisterCustomerRequest
} from '../../../../models/auth.model';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './register.html',
  styleUrl: './register.scss'
})
export class Register {
  private authService = inject(AuthService);
  private router = inject(Router);

  userType: 'Business' | 'Customer' = 'Customer';

  businessName = '';
  firstName = '';
  lastName = '';
  email = '';
  password = '';
  phoneNumber = '';
  address = '';

  errorMessage = '';
  successMessage = '';
  isLoading = false;

  onRegister(): void {
    this.errorMessage = '';
    this.successMessage = '';

    if (
      !this.email || !this.password ||
      !this.phoneNumber || !this.address
    ) {
      this.errorMessage = 'Please fill all required fields.';
      return;
    }

    if (this.userType === 'Business' && !this.businessName) {
      this.errorMessage = 'Business name is required.';
      return;
    }

    if (
      this.userType === 'Customer' &&
      (!this.firstName || !this.lastName)
    ) {
      this.errorMessage = 'First name and last name are required.';
      return;
    }

    this.isLoading = true;

    if (this.userType === 'Business') {
      const data: RegisterBusinessRequest = {
        businessName: this.businessName,
        email: this.email,
        password: this.password,
        phoneNumber: this.phoneNumber,
        address: this.address
      };

      this.authService.registerBusiness(data).subscribe({
        next: (response) => this.handleSuccess(response),
        error: (error) => this.handleError(error)
      });

    } else {
      const data: RegisterCustomerRequest = {
        firstName: this.firstName,
        lastName: this.lastName,
        email: this.email,
        password: this.password,
        phoneNumber: this.phoneNumber,
        address: this.address
      };

      this.authService.registerCustomer(data).subscribe({
        next: (response) => this.handleSuccess(response),
        error: (error) => this.handleError(error)
      });
    }
  }

  private handleSuccess(response: any): void {
    this.isLoading = false;
    this.successMessage =
      response.message || 'Registration successful!';

    setTimeout(() => {
      this.router.navigate(['/login']);
    }, 1500);
  }

  private handleError(error: any): void {
    this.isLoading = false;
    this.errorMessage =
      error.error?.message || 'Registration failed. Please try again.';
  }
}
