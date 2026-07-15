package com.retailflow.pos.security.jwt;

/** Embedded as a claim so a refresh token can never be replayed as an access token, or vice versa. */
public enum TokenType {
    ACCESS,
    REFRESH
}
