import { sequence } from 'astro:middleware';
import { handleAuthGuard } from './lib/auth-guard';
import { handleLocaleMiddleware } from './lib/locale';

export const onRequest = sequence(handleLocaleMiddleware, handleAuthGuard);
