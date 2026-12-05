/**
 * Authentication Types
 */

export interface SignupRequest {
  username: string;
  email: string;
  password: string;
  verification_code: string;
}
export interface LoginRequest {
  email: string;
  password: string;
}

export interface SendVerificationCodeRequest {
  email: string;
}

export interface VerifyEmailCodeRequest {
  email: string;
  code: string;
}

export interface AuthToken {
  session_token: string;
}

/** A single-use code the website trades for a session of its own; `expires_in` is in seconds. */
export interface HandoffCode {
  code: string;
  expires_in: number;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface VerifyPasswordResetCodeRequest {
  email: string;
  code: string;
}

export interface ResetPasswordRequest {
  email: string;
  code: string;
  new_password: string;
}
