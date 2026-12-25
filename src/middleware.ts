import { defineMiddleware } from 'astro:middleware';
import { handleLocaleMiddleware } from './lib/locale';

export const onRequest = defineMiddleware(handleLocaleMiddleware);
