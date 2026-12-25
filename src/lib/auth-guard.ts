import { isAdminCookieHeaderAuthenticated } from './admin-auth';

function normalizePathname(pathname: string): string {
  if (pathname.length > 1 && pathname.endsWith('/')) {
    return pathname.slice(0, -1);
  }
  return pathname;
}

export async function handleAuthGuard(
  context: { request: Request },
  next: () => Response | Promise<Response>,
): Promise<Response> {
  const pathname = normalizePathname(new URL(context.request.url).pathname);

  const isAdminPage = pathname === '/rashqaaa' || pathname.startsWith('/rashqaaa/');
  const isLoginPage = pathname === '/rashqaaa/login';
  if (isAdminPage && !isLoginPage) {
    if (!isAdminCookieHeaderAuthenticated(context.request.headers.get('cookie'))) {
      return new Response(null, {
        status: 302,
        headers: { Location: '/rashqaaa/login' },
      });
    }
    return next();
  }

  const isAdminApi = pathname === '/api/rashqaaa' || pathname.startsWith('/api/rashqaaa/');
  const isAuthApi = pathname === '/api/rashqaaa/auth';
  if (isAdminApi && !isAuthApi) {
    if (!isAdminCookieHeaderAuthenticated(context.request.headers.get('cookie'))) {
      return new Response(
        JSON.stringify({ ok: false, message: 'Unauthorized' }),
        {
          status: 401,
          headers: { 'Content-Type': 'application/json' },
        },
      );
    }
    return next();
  }

  return next();
}
