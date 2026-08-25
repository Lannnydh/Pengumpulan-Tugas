import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { jwtVerify } from 'jose'

const secretKey = process.env.JWT_SECRET || "default_secret_key_change_me_super_secret";
const key = new TextEncoder().encode(secretKey);

export async function middleware(request: NextRequest) {
  const sessionCookie = request.cookies.get('session')?.value;
  let isValidSession = false;

  if (sessionCookie) {
    try {
      await jwtVerify(sessionCookie, key, { algorithms: ["HS256"] });
      isValidSession = true;
    } catch (e) {
      isValidSession = false;
    }
  }
  
  const isAuthRoute = request.nextUrl.pathname.startsWith('/login') || request.nextUrl.pathname.startsWith('/register');
  const isApiAuthRoute = request.nextUrl.pathname.startsWith('/api/auth');
  const isShareRoute = request.nextUrl.pathname.startsWith('/share/');

  // Protect all routes except /login, /register, /api/auth, /share/
  if (!isValidSession && !isAuthRoute && !isApiAuthRoute && !isShareRoute) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  if (isValidSession && isAuthRoute) {
    return NextResponse.redirect(new URL('/', request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
