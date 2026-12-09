
export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthResponse {
  success: boolean;
  message: string;
  userId: number;
  email: string;
  role: string;
  token: string;
  expiresAt: string;
}

export interface RegisterBusinessRequest {
  businessName: string;
  email: string;
  password: string;
  phoneNumber: string;
  address: string;
}

export interface RegisterCustomerRequest {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  phoneNumber: string;
  address: string;
}
