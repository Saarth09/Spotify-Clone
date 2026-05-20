
// tiny PKCE helpers
function b64url(buf){return btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}
export async function sha256(str){const h=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(str));return b64url(h)}
export function randomString(len=64){const a=new Uint8Array(len);crypto.getRandomValues(a);return Array.from(a,x=>("0"+x.toString(16)).slice(-2)).join("")}
