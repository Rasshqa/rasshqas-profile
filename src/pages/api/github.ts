import type { APIRoute } from 'astro';

export const prerender = false;

interface GitHubRepoRaw {
  id: number;
  name: string;
  html_url: string;
  description: string | null;
  fork: boolean;
  stargazers_count: number;
  language: string | null;
  pushed_at: string;
  homepage: string | null;
}

export interface GitHubStatsPayload {
  login: string;
  profileUrl: string;
  publicRepos: number;
  followers: number;
  following: number;
  totalStars: number;
  createdAt: string;
  topLanguages: Array<{ name: string; count: number; percentage: number }>;
  recentRepos: Array<{
    id: number;
    name: string;
    url: string;
    description: string | null;
    language: string | null;
    stars: number;
    pushedAt: string;
    homepage: string | null;
  }>;
}

// Cache responses in memory for 10 minutes to stay well under unauthenticated GitHub rate limits.
let cachedPayload: { expiresAt: number; data: GitHubStatsPayload } | null = null;

export const GET: APIRoute = async () => {
  const now = Date.now();
  if (cachedPayload && cachedPayload.expiresAt > now) {
    return new Response(JSON.stringify({ ok: true, data: cachedPayload.data }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'public, max-age=300',
      },
    });
  }

  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'rashqa-portfolio-astro',
  };

  const token = import.meta.env.GITHUB_TOKEN || process.env.GITHUB_TOKEN;
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  try {
    const [userRes, reposRes] = await Promise.all([
      fetch('https://api.github.com/users/rasshqa', { headers }),
      fetch('https://api.github.com/users/rasshqa/repos?per_page=100&sort=pushed', { headers }),
    ]);

    if (!userRes.ok || !reposRes.ok) {
      return new Response(
        JSON.stringify({
          ok: false,
          code: 'GITHUB_UPSTREAM_ERROR',
          status: userRes.status,
        }),
        { status: 502, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const user = await userRes.json();
    const repos = (await reposRes.json()) as GitHubRepoRaw[];

    const sourceRepos = repos.filter((repo) => !repo.fork);
    const totalStars = sourceRepos.reduce((sum, repo) => sum + (repo.stargazers_count || 0), 0);

    const languageCounts = new Map<string, number>();
    for (const repo of sourceRepos) {
      if (repo.language) {
        languageCounts.set(repo.language, (languageCounts.get(repo.language) ?? 0) + 1);
      }
    }

    const totalTypedRepos = Array.from(languageCounts.values()).reduce((a, b) => a + b, 0) || 1;
    const topLanguages = Array.from(languageCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, count]) => ({
        name,
        count,
        percentage: Math.round((count / totalTypedRepos) * 100),
      }));

    const recentRepos = sourceRepos.slice(0, 4).map((repo) => ({
      id: repo.id,
      name: repo.name,
      url: repo.html_url,
      description: repo.description,
      language: repo.language,
      stars: repo.stargazers_count,
      pushedAt: repo.pushed_at,
      homepage: repo.homepage || null,
    }));

    const payload: GitHubStatsPayload = {
      login: user.login ?? 'rasshqa',
      profileUrl: user.html_url ?? 'https://github.com/rasshqa',
      publicRepos: Number(user.public_repos ?? sourceRepos.length),
      followers: Number(user.followers ?? 0),
      following: Number(user.following ?? 0),
      totalStars,
      createdAt: user.created_at ?? '2024-08-30T00:32:14Z',
      topLanguages,
      recentRepos,
    };

    cachedPayload = {
      expiresAt: now + 10 * 60 * 1000,
      data: payload,
    };

    return new Response(JSON.stringify({ ok: true, data: payload }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'public, max-age=300',
      },
    });
  } catch (error) {
    console.error('[api/github] Failed fetching GitHub stats:', error);
    return new Response(
      JSON.stringify({ ok: false, code: 'NETWORK_ERROR' }),
      { status: 503, headers: { 'Content-Type': 'application/json' } }
    );
  }
};
