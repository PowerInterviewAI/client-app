/**
 * Authentication API
 * Handles user authentication
 */

import { AUTH_TIMEOUT_MS, LOGOUT_TIMEOUT_MS } from '../consts.js';
import {
  AuthToken,
  ForgotPasswordRequest,
  HandoffCode,
  LoginRequest,
  ResetPasswordRequest,
  SendVerificationCodeRequest,
  SignupRequest,
  VerifyEmailCodeRequest,
  VerifyPasswordResetCodeRequest,
} from '../types/auth.js';
import { ApiClient, ApiResponse } from './client.js';

export class AuthApi extends ApiClient {
  /**
   * Send an email verification code to a prospective user
   */
  async sendVerificationCode(data: SendVerificationCodeRequest): Promise<ApiResponse<void>> {
    return this.post<void>('/api/auth/send-verification-code', data, AUTH_TIMEOUT_MS);
  }

  /**
   * Verify an email verification code
   */
  async verifyEmailCode(data: VerifyEmailCodeRequest): Promise<ApiResponse<void>> {
    return this.post<void>('/api/auth/verify-email-code', data, AUTH_TIMEOUT_MS);
  }

  /**
   * Login with credentials
   */
  async login(credentials: LoginRequest): Promise<ApiResponse<AuthToken>> {
    return this.post('/api/auth/login', credentials, AUTH_TIMEOUT_MS);
  }

  /**
   * A single-use code that signs the website in as this account (backend #89)
   */
  async createHandoff(timeoutMs?: number): Promise<ApiResponse<HandoffCode>> {
    return this.post('/api/auth/handoff', {}, timeoutMs);
  }

  /**
   * Logout current session
   */
  async logout(): Promise<ApiResponse<void>> {
    return this.get<void>('/api/auth/logout', undefined, LOGOUT_TIMEOUT_MS);
  }

  /**
   * Signup new user
   */
  async signup(data: SignupRequest): Promise<ApiResponse<AuthToken>> {
    return this.post('/api/auth/signup', data, AUTH_TIMEOUT_MS);
  }

  /**
   * Request a password reset code.
   *
   * Succeeds whether or not the address has an account - the backend answers identically
   * either way so that the endpoint cannot be used to test who has one.
   */
  async forgotPassword(data: ForgotPasswordRequest): Promise<ApiResponse<void>> {
    return this.post<void>('/api/auth/forgot-password', data, AUTH_TIMEOUT_MS);
  }

  /**
   * Check a password reset code without spending it
   */
  async verifyPasswordResetCode(data: VerifyPasswordResetCodeRequest): Promise<ApiResponse<void>> {
    return this.post<void>('/api/auth/verify-password-reset-code', data, AUTH_TIMEOUT_MS);
  }

  /**
   * Set a new password from a reset code
   */
  async resetPassword(data: ResetPasswordRequest): Promise<ApiResponse<void>> {
    return this.post<void>('/api/auth/reset-password', data, AUTH_TIMEOUT_MS);
  }
}
