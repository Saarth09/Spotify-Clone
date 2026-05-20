// src/spotify/auth.js
import { randomString, sha256 } from "./pkce";

// ----- ENV -----
const CLIENT_ID     = import.meta.env.VITE_SPOTIFY_CLIENT_ID?.trim();
const REDIRECT_URI  = import.meta.env.VITE_SPOTIFY_REDIRECT_URI?.trim();
// Optional override of scopes via env; else default list below
const ENV_SCOPES    = import.meta.env.VITE_SPOTIFY_SCOPES?.trim();

const AUTH_URL  = "https://accounts.spotify.com/authorize";
const TOKEN_URL = "https://accounts.spotify.com/api/token";

// Minimal scopes required for Web Playback SDK + control
const DEFAULT_SCOPES = [
  "streaming",
  "user-read-email",
  "user-read-private",
  "user-read-playback-state",
  "user-modify-playback-state",
  "user-library-read",
  "playlist-read-private",
  "playlist-read-collaborative",
];

const SCOPES = (ENV_SCOPES && ENV_SCOPES.length)
  ? ENV_SCOPES
  : DEFAULT_SCOPES.join(" ");

// Storage keys
const K_VERIFIER = "sp_code_verifier";
const K_TOKENS   = "sp_tokens"; // {access_token, refresh_token, expires_at}

// --- helpers ---
export const getTokens = () => {
  try { return JSON.parse(localStorage.getItem(K_TOKENS)); } catch { return null; }
};
const setTokens = (v) => localStorage.setItem(K_TOKENS, JSON.stringify(v));
export const clearTokens = () => localStorage.removeItem(K_TOKENS);

// --- login (PKCE) ---
export async function beginLogin(){
  if (!CLIENT_ID || !REDIRECT_URI) {
    console.error("Missing VITE_SPOTIFY_CLIENT_ID or VITE_SPOTIFY_REDIRECT_URI");
    alert("Spotify env vars missing. Check .env.*");
    return;
  }
  const verifier  = randomString(64);
  sessionStorage.setItem(K_VERIFIER, verifier);
  const challenge = await sha256(verifier);

  const qs = new URLSearchParams({
    client_id: CLIENT_ID,
    response_type: "code",
    redirect_uri: REDIRECT_URI,      // must exactly match dashboard
    code_challenge_method: "S256",
    code_challenge: challenge,
    scope: SCOPES,
  });
  location.href = `${AUTH_URL}?${qs.toString()}`;
}

// --- handle /callback ---
export async function handleCallbackIfNeeded(){
  try {
    if (!location.pathname.endsWith("/callback")) return null;
    const code = new URL(location.href).searchParams.get("code");
    const verifier = sessionStorage.getItem(K_VERIFIER);
    if (!code || !verifier) return null;

    const body = new URLSearchParams({
      client_id: CLIENT_ID,
      grant_type: "authorization_code",
      code,
      redirect_uri: REDIRECT_URI,
      code_verifier: verifier,
    });

    const res = await fetch(TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
    });

    if (!res.ok) {
      const text = await res.text();
      console.error("Token exchange failed", res.status, text);
      throw new Error("Token exchange failed");
    }

    const data = await res.json();
    const tokens = {
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      expires_at: Date.now() + (Math.max(30, data.expires_in) - 30) * 1000,
    };
    setTokens(tokens);

    // go back to app root (strip /callback and query)
    const base = REDIRECT_URI.replace(/\/callback\/?$/, "");
    history.replaceState({}, "", base);
    return tokens;
  } catch (e) {
    console.error(e);
    return null;
  }
}

// --- ensure fresh token (PKCE refresh) ---
export async function ensureFreshToken(){
  const t = getTokens();
  if (!t) return null;
  if (Date.now() < t.expires_at) return t;

  const body = new URLSearchParams({
    client_id: CLIENT_ID,
    grant_type: "refresh_token",
    refresh_token: t.refresh_token,
  });

  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });

  if (!res.ok) {
    console.error("Refresh failed", res.status);
    return null;
  }

  const data = await res.json();
  const updated = {
    access_token: data.access_token,
    refresh_token: data.refresh_token || t.refresh_token,
    expires_at: Date.now() + (Math.max(30, data.expires_in) - 30) * 1000,
  };
  setTokens(updated);
  return updated;
}
