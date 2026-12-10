export interface AccessTokenPayload {
  sub: string;
  sid: string;
  kind: 'access';
}

export interface AuthPrincipal {
  sessionId: string;

  user: {
    id: string;
    name: string;
    email: string;
    isPlatformAdmin: boolean;
  };
}

export interface AuthenticatedRequest {
  headers: {
    authorization?: string;
  };

  auth: AuthPrincipal;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
  expiresIn: number;
}