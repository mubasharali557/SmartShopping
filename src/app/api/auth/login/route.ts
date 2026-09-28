import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  const body = await request.json();
  const { username, password } = body;

  // Simple hardcoded check
  if (username === 'admin' && password === 'admin123') {
    const response = NextResponse.json({ success: true });
    response.cookies.set({
      name: 'admin-token',
      value: 'authenticated',
      httpOnly: true,
      path: '/',
      maxAge: 60 * 60 * 24 * 7, // 1 week
    });
    return response;
  }

  return NextResponse.json(
    { error: 'Invalid username or password' },
    { status: 401 }
  );
}
