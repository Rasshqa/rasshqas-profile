import { createElement, type CSSProperties } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { IconType } from 'react-icons';
import { FaCode } from 'react-icons/fa6';
import {
  SiAstro,
  SiCss,
  SiDart,
  SiDocker,
  SiFlutter,
  SiGit,
  SiGo,
  SiHtml5,
  SiJavascript,
  SiLaravel,
  SiLinux,
  SiMysql,
  SiNetlify,
  SiNextdotjs,
  SiNodedotjs,
  SiPhp,
  SiPostgresql,
  SiPython,
  SiReact,
  SiRust,
  SiSqlite,
  SiTailwindcss,
  SiTypescript,
  SiVercel,
} from 'react-icons/si';

export type TechIconKey =
  | 'js'
  | 'ts'
  | 'php'
  | 'dart'
  | 'next'
  | 'flutter'
  | 'laravel'
  | 'astro'
  | 'go'
  | 'rust'
  | 'pg'
  | 'mysql'
  | 'sqlite'
  | 'vps'
  | 'vercel'
  | 'netlify'
  | 'python'
  | 'react'
  | 'node'
  | 'docker'
  | 'git'
  | 'tailwind'
  | 'html'
  | 'css'
  | 'code';

interface TechIconSpec {
  Icon: IconType;
  color: string;
}

const TECH_ICON_MAP: Record<TechIconKey, TechIconSpec> = {
  js: { Icon: SiJavascript, color: '#F7DF1E' },
  ts: { Icon: SiTypescript, color: '#3178C6' },
  php: { Icon: SiPhp, color: '#A5B4FC' },
  dart: { Icon: SiDart, color: '#29B6F6' },
  next: { Icon: SiNextdotjs, color: '#F8FAFC' },
  flutter: { Icon: SiFlutter, color: '#54C5F8' },
  laravel: { Icon: SiLaravel, color: '#FF2D20' },
  astro: { Icon: SiAstro, color: '#FF5D01' },
  go: { Icon: SiGo, color: '#00ADD8' },
  rust: { Icon: SiRust, color: '#E2E8F0' },
  pg: { Icon: SiPostgresql, color: '#60A5FA' },
  mysql: { Icon: SiMysql, color: '#F59E0B' },
  sqlite: { Icon: SiSqlite, color: '#7DD3FC' },
  vps: { Icon: SiLinux, color: '#FACC15' },
  vercel: { Icon: SiVercel, color: '#F8FAFC' },
  netlify: { Icon: SiNetlify, color: '#00C7B7' },
  python: { Icon: SiPython, color: '#FFD43B' },
  react: { Icon: SiReact, color: '#61DAFB' },
  node: { Icon: SiNodedotjs, color: '#68A063' },
  docker: { Icon: SiDocker, color: '#2496ED' },
  git: { Icon: SiGit, color: '#F05032' },
  tailwind: { Icon: SiTailwindcss, color: '#38BDF8' },
  html: { Icon: SiHtml5, color: '#E34F26' },
  css: { Icon: SiCss, color: '#38BDF8' },
  code: { Icon: FaCode, color: '#94A3B8' },
};

export function resolveTechIconKey(iconKey: string, fallbackName = ''): TechIconKey {
  const key = (iconKey || '').trim().toLowerCase();
  const name = (fallbackName || '').trim().toLowerCase();
  const hay = `${key} ${name}`;

  if (key === 'js' || key === 'javascript') return 'js';
  if (key === 'ts' || key === 'typescript') return 'ts';
  if (key === 'php') return 'php';
  if (key === 'dart') return 'dart';
  if (key === 'next' || key === 'nextjs' || key === 'next.js') return 'next';
  if (key === 'flutter') return 'flutter';
  if (key === 'laravel') return 'laravel';
  if (key === 'astro') return 'astro';
  if (key === 'go' || key === 'golang') return 'go';
  if (key === 'rust' || key === 'rs') return 'rust';
  if (key === 'pg' || key === 'postgres' || key === 'postgresql') return 'pg';
  if (key === 'mysql' || key === 'mariadb' || key === 'sql') return 'mysql';
  if (key === 'sqlite' || key === 'sqlt') return 'sqlite';
  if (key === 'vps' || key === 'linux' || key === 'server') return 'vps';
  if (key === 'vercel') return 'vercel';
  if (key === 'netlify' || key === 'hosting') return 'netlify';
  if (key === 'python' || key === 'py') return 'python';
  if (key === 'react' || key === 'reactjs') return 'react';
  if (key === 'node' || key === 'nodejs' || key === 'node.js') return 'node';
  if (key === 'docker') return 'docker';
  if (key === 'git' || key === 'github') return 'git';
  if (key === 'tailwind' || key === 'tailwindcss') return 'tailwind';
  if (key === 'html' || key === 'html5') return 'html';
  if (key === 'css' || key === 'css3') return 'css';

  // Fallback substring matching for CMS-added custom skills
  if (hay.includes('javascript')) return 'js';
  if (hay.includes('typescript')) return 'ts';
  if (hay.includes('php')) return 'php';
  if (hay.includes('dart')) return 'dart';
  if (hay.includes('next')) return 'next';
  if (hay.includes('flutter')) return 'flutter';
  if (hay.includes('laravel')) return 'laravel';
  if (hay.includes('astro')) return 'astro';
  if (hay.includes('golang') || /\bgo\b/.test(hay)) return 'go';
  if (hay.includes('rust')) return 'rust';
  if (hay.includes('postgres') || hay.includes('neon')) return 'pg';
  if (hay.includes('mysql') || hay.includes('maria')) return 'mysql';
  if (hay.includes('sqlite')) return 'sqlite';
  if (hay.includes('linux') || hay.includes('vps') || hay.includes('ubuntu')) return 'vps';
  if (hay.includes('vercel')) return 'vercel';
  if (hay.includes('netlify')) return 'netlify';
  if (hay.includes('python')) return 'python';
  if (hay.includes('react')) return 'react';
  if (hay.includes('node')) return 'node';
  if (hay.includes('docker')) return 'docker';
  if (hay.includes('git')) return 'git';
  if (hay.includes('tailwind')) return 'tailwind';
  if (hay.includes('html')) return 'html';
  if (hay.includes('css')) return 'css';

  return 'code';
}

const iconImageCache = new Map<string, Promise<HTMLImageElement | null>>();

/**
 * Serializes a `react-icons` SVG element to an HTMLImageElement so Three.js
 * CanvasTextures (e.g. the 3D Periodic Board) render the exact official brand icons.
 */
export function loadReactIconImage(
  iconKey: string,
  fallbackName?: string,
  size = 128,
): Promise<HTMLImageElement | null> {
  if (typeof window === 'undefined' || typeof Image === 'undefined') {
    return Promise.resolve(null);
  }
  const resolved = resolveTechIconKey(iconKey, fallbackName);
  const cacheKey = `${resolved}:${size}`;
  const existing = iconImageCache.get(cacheKey);
  if (existing) return existing;

  const { Icon, color } = TECH_ICON_MAP[resolved];
  let markup = renderToStaticMarkup(createElement(Icon, { size, color }));
  if (!markup.includes('xmlns=')) {
    markup = markup.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  }
  const dataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;

  const promise = new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });

  iconImageCache.set(cacheKey, promise);
  return promise;
}

export interface TechSkillIconProps {
  iconKey: string;
  name?: string;
  size?: number;
  className?: string;
  style?: CSSProperties;
}

export function TechSkillIcon({
  iconKey,
  name,
  size = 32,
  className,
  style,
}: TechSkillIconProps) {
  const resolved = resolveTechIconKey(iconKey, name);
  const { Icon, color } = TECH_ICON_MAP[resolved];
  return (
    <Icon
      size={size}
      color={color}
      className={className}
      style={style}
      aria-hidden="true"
    />
  );
}
