import { ApiError } from '@/shared/api/apiError';
import { endpoints } from '@/shared/api/endpoints';
import { parseResponse } from '@/shared/api/parseResponse';

import { authApi } from '../api';
import { canUseEmployeeApp, EMPLOYEES_ONLY_MESSAGE } from '../domain/employeeAccess';
import { toLoginIdentifier } from '../domain/loginIdentifier';
import type { LoginCredentials } from '../types';

import {
  mobileLoginResponseSchema,
  refreshTokenResponseSchema,
  type FirstTimePasswordRequestDto,
  type MobileLoginRequestDto,
  type MobileLoginResponseDto,
} from './dto';

/** What a successful login returns. */
export interface LoginResult {
  accessToken: string;
  refreshToken?: string;
  /** The account still has its admin-issued temporary password. */
  mustChangePassword: boolean;
}

export interface TokenPair {
  accessToken: string;
  refreshToken?: string;
}

/**
 * Refuses supervisor and admin accounts with a `forbidden` ApiError: the app is for employees only,
 * and refusing before the token is used means it is never stored.
 */
function assertEmployee(response: MobileLoginResponseDto, endpoint: string): void {
  if (canUseEmployeeApp(response.user.role)) return;
  throw new ApiError({
    type: 'forbidden',
    message: EMPLOYEES_ONLY_MESSAGE,
    endpoint,
    method: 'POST',
    retryable: false,
  });
}

export const authRepository = {
  /** Exchanges sign-in credentials for an access token. Rejects with ApiError. */
  async login(credentials: LoginCredentials): Promise<LoginResult> {
    const url = endpoints.auth.mobileLogin;
    const request: MobileLoginRequestDto = {
      phone: toLoginIdentifier(credentials.phone),
      password: credentials.password,
    };
    const response = parseResponse(mobileLoginResponseSchema, await authApi.login(request), url);
    assertEmployee(response, url);
    return {
      accessToken: response.accessToken,
      ...(response.refreshToken ? { refreshToken: response.refreshToken } : {}),
      mustChangePassword: response.mustChangePassword ?? response.user.mustChangePassword ?? false,
    };
  },

  /**
   * Replaces the temporary password with the user's own and resolves to fresh tokens
   * (POST /auth/first-time-password). `credentials` are the ones that just signed in.
   */
  async setFirstPassword(credentials: LoginCredentials, newPassword: string): Promise<TokenPair> {
    const url = endpoints.auth.firstTimePassword;
    const request: FirstTimePasswordRequestDto = {
      phoneOrUserId: toLoginIdentifier(credentials.phone),
      temporaryPassword: credentials.password,
      newPassword,
    };
    const response = parseResponse(
      mobileLoginResponseSchema,
      await authApi.setFirstPassword(request),
      url,
    );
    assertEmployee(response, url);
    return {
      accessToken: response.accessToken,
      ...(response.refreshToken ? { refreshToken: response.refreshToken } : {}),
    };
  },

  /** Exchanges a refresh token for a rotated token pair (POST /auth/refresh). */
  async refresh(refreshToken: string): Promise<TokenPair> {
    const url = endpoints.auth.refresh;
    const response = parseResponse(
      refreshTokenResponseSchema,
      await authApi.refresh(refreshToken),
      url,
    );
    return {
      accessToken: response.accessToken,
      ...(response.refreshToken ? { refreshToken: response.refreshToken } : {}),
    };
  },

  /** Best-effort server-side session revocation (POST /auth/logout). */
  async logout(refreshToken?: string | null): Promise<void> {
    await authApi.logout(refreshToken);
  },
};
