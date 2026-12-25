import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type {
  BookWork,
  PortfolioData,
  ProjectEntry,
  ServiceItem,
  SkillItem,
  TrackRecordItem,
} from '../data/portfolio';
import type { ContentSectionKey } from '../lib/content-store';

type AdminTab = ContentSectionKey | 'inquiries';

interface InquiryRow {
  id: number;
  clientName: string;
  clientEmail: string;
  companyOrOrg: string | null;
  serviceType: string;
  timelineTarget: string | null;
  projectSummary: string;
  createdAt: string;
}

export default function AdminDashboard() {
  const [authChecked, setAuthChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [usingDefaultPassword, setUsingDefaultPassword] = useState(false);
  const [dbConnected, setDbConnected] = useState(false);

  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('profile');
  const [data, setData] = useState<PortfolioData | null>(null);
  const [inquiries, setInquiries] = useState<InquiryRow[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusNotice, setStatusNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  const loadAll = useCallback(async () => {
    setLoadingData(true);
    try {
      const [contentRes, inqRes] = await Promise.all([
        fetch('/api/admin/content'),
        fetch('/api/admin/inquiries'),
      ]);
      if (contentRes.ok) {
        const cJson = await contentRes.json();
        setData(cJson.data);
        setDbConnected(Boolean(cJson.dbConnected));
      }
      if (inqRes.ok) {
        const iJson = await inqRes.json();
        setInquiries(Array.isArray(iJson.inquiries) ? iJson.inquiries : []);
      }
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    fetch('/api/admin/auth')
      .then((r) => r.json())
      .then((res) => {
        setAuthenticated(Boolean(res.authenticated));
        setUsingDefaultPassword(Boolean(res.usingDefaultPassword));
        setDbConnected(Boolean(res.dbConnected));
        setAuthChecked(true);
        if (res.authenticated) loadAll();
      })
      .catch(() => setAuthChecked(true));
  }, [loadAll]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setLoggingIn(true);
    setLoginError('');
    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setLoginError(json.message || 'Login gagal.');
        return;
      }
      setAuthenticated(true);
      setPassword('');
      loadAll();
    } catch {
      setLoginError('Gagal menghubungi server.');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/admin/auth', { method: 'DELETE' });
    setAuthenticated(false);
    setData(null);
  };

  const handleSaveSection = async (key: ContentSectionKey) => {
    if (!data) return;
    setSaving(true);
    setStatusNotice(null);
    try {
      const res = await fetch('/api/admin/content', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sectionKey: key, payload: data[key] }),
      });
      const json = await res.json();
      if (res.ok && json.ok) {
        setStatusNotice({ type: 'ok', text: json.message });
      } else {
        setStatusNotice({ type: 'err', text: json.message || 'Gagal menyimpan data.' });
      }
    } catch {
      setStatusNotice({ type: 'err', text: 'Gagal terhubung ke server.' });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteInquiry = async (id: number) => {
    const res = await fetch('/api/admin/inquiries', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    });
    if (res.ok) {
      setInquiries((prev) => prev.filter((item) => item.id !== id));
    }
  };

  if (!authChecked) {
    return (
      <div role="status" className="mx-auto max-w-5xl px-4 py-16 text-center">
        <p className="font-mono-code text-xs text-[var(--text-muted)]">Checking admin session...</p>
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <div className="border border-[var(--border-strong)] bg-[var(--bg-surface)] p-6 sm:p-8">
          <p className="font-mono-code text-xs text-[var(--accent)]">ADMIN CMS // SUPABASE POSTGRES</p>
          <h1 className="font-poster poster-slant mt-2 text-4xl uppercase text-[var(--text-primary)]">
            LOGIN ADMIN
          </h1>

          {usingDefaultPassword && (
            <p className="mt-3 border border-[var(--border-strong)] bg-[var(--bg-primary)] p-3 font-mono-code text-xs text-[var(--text-muted)]">
              Local dev mode: set ADMIN_PASSWORD in .env before production. Default local password:
              rashqa-admin-dev
            </p>
          )}

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-bold uppercase text-[var(--text-primary)]"
              >
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                className="mt-1.5 min-h-[44px] w-full border border-[var(--border-strong)] bg-[var(--bg-primary)] px-3 text-sm text-[var(--text-primary)]"
              />
            </div>

            {loginError && (
              <p role="alert" className="text-xs font-semibold text-[var(--accent)]">
                {loginError}
              </p>
            )}

            <button
              type="submit"
              disabled={loggingIn}
              className="inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center border border-[var(--accent-fill)] bg-[var(--accent-fill)] text-xs font-bold tracking-wider uppercase text-[var(--accent-contrast)]"
            >
              {loggingIn ? 'Checking...' : 'Masuk Dashboard'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const tabs: Array<{ id: AdminTab; label: string }> = [
    { id: 'profile', label: 'Profile' },
    { id: 'services', label: 'Services' },
    { id: 'projects', label: 'Projects' },
    { id: 'skills', label: 'Skills (3D)' },
    { id: 'books', label: 'Books' },
    { id: 'records', label: 'Records' },
    { id: 'inquiries', label: `Inquiries (${inquiries.length})` },
  ];

  const inputCls =
    'min-h-[42px] w-full border border-[var(--border-strong)] bg-[var(--bg-primary)] px-3 text-sm text-[var(--text-primary)]';

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
        <div>
          <p className="font-mono-code text-xs text-[var(--accent)]">
            SUPABASE CMS // {dbConnected ? 'DATABASE CONNECTED' : 'DATABASE_URL NOT SET'}
          </p>
          <h1 className="font-poster poster-slant mt-1 text-4xl uppercase text-[var(--text-primary)]">
            PORTFOLIO ADMIN
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          <a
            href="/"
            className="inline-flex min-h-[44px] items-center border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-xs font-bold uppercase text-[var(--text-primary)] hover:border-[var(--accent)]"
          >
            Lihat Site
          </a>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex min-h-[44px] cursor-pointer items-center border border-[var(--border-strong)] px-4 text-xs font-bold uppercase text-[var(--text-muted)] hover:border-[var(--accent)] hover:text-[var(--text-primary)]"
          >
            Logout
          </button>
        </div>
      </div>

      {!dbConnected && (
        <div
          role="status"
          className="mt-5 border border-[var(--accent)] bg-[var(--bg-surface)] p-4 text-xs text-[var(--text-primary)]"
        >
          Variabel <code>DATABASE_URL</code> Supabase Postgres belum diisi di <code>.env</code>. Anda
          tetap bisa mengedit tampilan form di sini; isi <code>DATABASE_URL</code> agar tombol
          Simpan menyimpan permanen ke Supabase Postgres.
        </div>
      )}

      <div role="tablist" className="mt-6 flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => {
              setActiveTab(tab.id);
              setStatusNotice(null);
            }}
            className={`inline-flex min-h-[44px] cursor-pointer items-center border px-4 text-xs font-bold uppercase transition-colors ${
              activeTab === tab.id
                ? 'border-[var(--accent-fill)] bg-[var(--accent-fill)] text-[var(--accent-contrast)]'
                : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent)]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {statusNotice && (
        <div
          role={statusNotice.type === 'err' ? 'alert' : 'status'}
          className="mt-5 border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 text-sm text-[var(--text-primary)]"
        >
          {statusNotice.text}
        </div>
      )}

      {loadingData || !data ? (
        <p role="status" className="mt-8 font-mono-code text-xs text-[var(--text-muted)]">
          Loading CMS data...
        </p>
      ) : (
        <div className="mt-6 border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 sm:p-7">
          {activeTab === 'profile' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block text-xs font-bold uppercase">
                  Full Name
                  <input
                    className={`${inputCls} mt-1`}
                    value={data.profile.fullName}
                    onChange={(e) =>
                      setData({ ...data, profile: { ...data.profile, fullName: e.target.value } })
                    }
                  />
                </label>
                <label className="block text-xs font-bold uppercase">
                  Hero Display Name
                  <input
                    className={`${inputCls} mt-1`}
                    value={data.profile.shortName}
                    onChange={(e) =>
                      setData({ ...data, profile: { ...data.profile, shortName: e.target.value } })
                    }
                  />
                </label>
                <label className="block text-xs font-bold uppercase">
                  Tagline (ID)
                  <input
                    className={`${inputCls} mt-1`}
                    value={data.profile.tagline.id}
                    onChange={(e) =>
                      setData({
                        ...data,
                        profile: {
                          ...data.profile,
                          tagline: { ...data.profile.tagline, id: e.target.value },
                        },
                      })
                    }
                  />
                </label>
                <label className="block text-xs font-bold uppercase">
                  Tagline (EN)
                  <input
                    className={`${inputCls} mt-1`}
                    value={data.profile.tagline.en}
                    onChange={(e) =>
                      setData({
                        ...data,
                        profile: {
                          ...data.profile,
                          tagline: { ...data.profile.tagline, en: e.target.value },
                        },
                      })
                    }
                  />
                </label>
                <label className="block text-xs font-bold uppercase">
                  Front Default Photo URL
                  <input
                    className={`${inputCls} mt-1`}
                    value={data.profile.photoFrontDefaultUrl}
                    onChange={(e) =>
                      setData({
                        ...data,
                        profile: { ...data.profile, photoFrontDefaultUrl: e.target.value },
                      })
                    }
                  />
                </label>
                <label className="block text-xs font-bold uppercase">
                  Front Hover Mask Photo URL
                  <input
                    className={`${inputCls} mt-1`}
                    value={data.profile.photoFrontMaskUrl}
                    onChange={(e) =>
                      setData({
                        ...data,
                        profile: { ...data.profile, photoFrontMaskUrl: e.target.value },
                      })
                    }
                  />
                </label>
                <label className="block text-xs font-bold uppercase">
                  Back Default Photo URL
                  <input
                    className={`${inputCls} mt-1`}
                    value={data.profile.photoBackDefaultUrl}
                    onChange={(e) =>
                      setData({
                        ...data,
                        profile: { ...data.profile, photoBackDefaultUrl: e.target.value },
                      })
                    }
                  />
                </label>
                <label className="block text-xs font-bold uppercase">
                  Back Hover Mask Photo URL
                  <input
                    className={`${inputCls} mt-1`}
                    value={data.profile.photoBackMaskUrl}
                    onChange={(e) =>
                      setData({
                        ...data,
                        profile: { ...data.profile, photoBackMaskUrl: e.target.value },
                      })
                    }
                  />
                </label>
                <label className="block text-xs font-bold uppercase">
                  Email
                  <input
                    className={`${inputCls} mt-1`}
                    value={data.profile.contacts.email}
                    onChange={(e) =>
                      setData({
                        ...data,
                        profile: {
                          ...data.profile,
                          contacts: { ...data.profile.contacts, email: e.target.value },
                        },
                      })
                    }
                  />
                </label>
                <label className="block text-xs font-bold uppercase">
                  TOEIC Score
                  <input
                    type="number"
                    className={`${inputCls} mt-1`}
                    value={data.profile.toeicScore}
                    onChange={(e) =>
                      setData({
                        ...data,
                        profile: { ...data.profile, toeicScore: Number(e.target.value) || 0 },
                      })
                    }
                  />
                </label>
              </div>

              <button
                type="button"
                disabled={saving}
                onClick={() => handleSaveSection('profile')}
                className="inline-flex min-h-[46px] cursor-pointer items-center border border-[var(--accent-fill)] bg-[var(--accent-fill)] px-6 text-xs font-bold uppercase text-[var(--accent-contrast)]"
              >
                {saving ? 'Saving...' : 'Simpan Profile ke Supabase'}
              </button>
            </div>
          )}

          {activeTab === 'projects' && (
            <div className="space-y-5">
              {data.projects.map((proj, idx) => (
                <div
                  key={`${proj.slug}-${idx}`}
                  className="space-y-3 border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono-code text-xs text-[var(--accent)]">
                      PROJECT #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setData({
                          ...data,
                          projects: data.projects.filter((_, i) => i !== idx),
                        })
                      }
                      className="min-h-[44px] cursor-pointer px-3 text-xs font-bold uppercase text-[var(--accent)]"
                    >
                      Hapus
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <input
                      className={inputCls}
                      placeholder="Judul (ID)"
                      value={proj.title.id}
                      onChange={(e) => {
                        const next = [...data.projects];
                        next[idx] = {
                          ...proj,
                          isPlaceholder: false,
                          title: { ...proj.title, id: e.target.value },
                        };
                        setData({ ...data, projects: next });
                      }}
                    />
                    <input
                      className={inputCls}
                      placeholder="Title (EN)"
                      value={proj.title.en}
                      onChange={(e) => {
                        const next = [...data.projects];
                        next[idx] = {
                          ...proj,
                          isPlaceholder: false,
                          title: { ...proj.title, en: e.target.value },
                        };
                        setData({ ...data, projects: next });
                      }}
                    />
                    <input
                      className={inputCls}
                      placeholder="Ringkasan (ID)"
                      value={proj.summary.id}
                      onChange={(e) => {
                        const next = [...data.projects];
                        next[idx] = { ...proj, summary: { ...proj.summary, id: e.target.value } };
                        setData({ ...data, projects: next });
                      }}
                    />
                    <input
                      className={inputCls}
                      placeholder="Summary (EN)"
                      value={proj.summary.en}
                      onChange={(e) => {
                        const next = [...data.projects];
                        next[idx] = { ...proj, summary: { ...proj.summary, en: e.target.value } };
                        setData({ ...data, projects: next });
                      }}
                    />
                    <input
                      className={inputCls}
                      placeholder="Stack (comma separated)"
                      value={proj.stack.join(', ')}
                      onChange={(e) => {
                        const next = [...data.projects];
                        next[idx] = {
                          ...proj,
                          stack: e.target.value
                            .split(',')
                            .map((s) => s.trim())
                            .filter(Boolean),
                        };
                        setData({ ...data, projects: next });
                      }}
                    />
                    <input
                      className={inputCls}
                      placeholder="GitHub Repo URL"
                      value={proj.repoUrl ?? ''}
                      onChange={(e) => {
                        const next = [...data.projects];
                        next[idx] = { ...proj, repoUrl: e.target.value };
                        setData({ ...data, projects: next });
                      }}
                    />
                    <input
                      className={inputCls}
                      placeholder="Live Demo URL (optional)"
                      value={proj.liveUrl ?? ''}
                      onChange={(e) => {
                        const next = [...data.projects];
                        next[idx] = { ...proj, liveUrl: e.target.value };
                        setData({ ...data, projects: next });
                      }}
                    />
                  </div>
                </div>
              ))}

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => {
                    const fresh: ProjectEntry = {
                      slug: `project-${Date.now()}`,
                      isPlaceholder: false,
                      title: { id: 'Proyek Baru', en: 'New Project' },
                      role: { id: 'Full Stack Developer', en: 'Full Stack Developer' },
                      summary: { id: 'Deskripsi singkat proyek.', en: 'Short project summary.' },
                      stack: ['Next.js', 'PostgreSQL'],
                      repoUrl: 'https://github.com/rasshqa',
                    };
                    setData({ ...data, projects: [...data.projects, fresh] });
                  }}
                  className="inline-flex min-h-[44px] cursor-pointer items-center border border-[var(--border-strong)] bg-[var(--bg-primary)] px-4 text-xs font-bold uppercase text-[var(--text-primary)]"
                >
                  + Tambah Proyek
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSaveSection('projects')}
                  className="inline-flex min-h-[44px] cursor-pointer items-center border border-[var(--accent-fill)] bg-[var(--accent-fill)] px-6 text-xs font-bold uppercase text-[var(--accent-contrast)]"
                >
                  {saving ? 'Saving...' : 'Simpan Projects ke Supabase'}
                </button>
              </div>
            </div>
          )}

          {activeTab === 'services' && (
            <div className="space-y-4">
              {data.services.map((srv, idx) => (
                <div
                  key={`${srv.code}-${idx}`}
                  className="grid grid-cols-1 gap-3 border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-4 sm:grid-cols-2"
                >
                  <input
                    className={inputCls}
                    value={srv.title.id}
                    placeholder="Judul Layanan (ID)"
                    onChange={(e) => {
                      const next = [...data.services];
                      next[idx] = { ...srv, title: { ...srv.title, id: e.target.value } };
                      setData({ ...data, services: next });
                    }}
                  />
                  <input
                    className={inputCls}
                    value={srv.title.en}
                    placeholder="Service Title (EN)"
                    onChange={(e) => {
                      const next = [...data.services];
                      next[idx] = { ...srv, title: { ...srv.title, en: e.target.value } };
                      setData({ ...data, services: next });
                    }}
                  />
                  <input
                    className={inputCls}
                    value={srv.summary.id}
                    placeholder="Ringkasan (ID)"
                    onChange={(e) => {
                      const next = [...data.services];
                      next[idx] = { ...srv, summary: { ...srv.summary, id: e.target.value } };
                      setData({ ...data, services: next });
                    }}
                  />
                  <div className="flex gap-2">
                    <input
                      className={inputCls}
                      value={srv.tags.join(', ')}
                      placeholder="Tags"
                      onChange={(e) => {
                        const next = [...data.services];
                        next[idx] = {
                          ...srv,
                          tags: e.target.value
                            .split(',')
                            .map((t) => t.trim())
                            .filter(Boolean),
                        };
                        setData({ ...data, services: next });
                      }}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setData({
                          ...data,
                          services: data.services.filter((_, i) => i !== idx),
                        })
                      }
                      className="min-h-[42px] shrink-0 cursor-pointer border border-[var(--border-strong)] px-3 text-xs font-bold uppercase text-[var(--accent)]"
                    >
                      Del
                    </button>
                  </div>
                </div>
              ))}
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => {
                    const nextCode = String(data.services.length + 1).padStart(2, '0');
                    const item: ServiceItem = {
                      code: nextCode,
                      title: { id: 'Layanan Baru', en: 'New Service' },
                      summary: { id: 'Ringkasan layanan.', en: 'Service summary.' },
                      tags: ['Web'],
                    };
                    setData({ ...data, services: [...data.services, item] });
                  }}
                  className="inline-flex min-h-[44px] cursor-pointer items-center border border-[var(--border-strong)] bg-[var(--bg-primary)] px-4 text-xs font-bold uppercase"
                >
                  + Tambah Layanan
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSaveSection('services')}
                  className="inline-flex min-h-[44px] cursor-pointer items-center border border-[var(--accent-fill)] bg-[var(--accent-fill)] px-6 text-xs font-bold uppercase text-[var(--accent-contrast)]"
                >
                  {saving ? 'Saving...' : 'Simpan Services ke Supabase'}
                </button>
              </div>
            </div>
          )}

          {activeTab === 'skills' && (
            <div className="space-y-3">
              {data.skills.map((skill, idx) => (
                <div
                  key={`${skill.id}-${idx}`}
                  className="grid grid-cols-1 gap-2 border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-3 sm:grid-cols-5"
                >
                  <input
                    className={inputCls}
                    value={skill.name}
                    placeholder="Skill Name"
                    onChange={(e) => {
                      const next = [...data.skills];
                      next[idx] = { ...skill, name: e.target.value };
                      setData({ ...data, skills: next });
                    }}
                  />
                  <input
                    className={inputCls}
                    value={skill.capLabel}
                    placeholder="Keycap Label"
                    onChange={(e) => {
                      const next = [...data.skills];
                      next[idx] = { ...skill, capLabel: e.target.value };
                      setData({ ...data, skills: next });
                    }}
                  />
                  <select
                    className={inputCls}
                    value={skill.status}
                    onChange={(e) => {
                      const next = [...data.skills];
                      next[idx] = { ...skill, status: e.target.value as SkillItem['status'] };
                      setData({ ...data, skills: next });
                    }}
                  >
                    <option value="core">Core</option>
                    <option value="learning">Learning</option>
                  </select>
                  <input
                    className={`${inputCls} sm:col-span-2`}
                    value={skill.summary.id}
                    placeholder="Deskripsi 1 baris (ID)"
                    onChange={(e) => {
                      const next = [...data.skills];
                      next[idx] = { ...skill, summary: { ...skill.summary, id: e.target.value } };
                      setData({ ...data, skills: next });
                    }}
                  />
                </div>
              ))}
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSaveSection('skills')}
                className="inline-flex min-h-[44px] cursor-pointer items-center border border-[var(--accent-fill)] bg-[var(--accent-fill)] px-6 text-xs font-bold uppercase text-[var(--accent-contrast)]"
              >
                {saving ? 'Saving...' : 'Simpan Skills 3D ke Supabase'}
              </button>
            </div>
          )}

          {activeTab === 'books' && (
            <div className="space-y-4">
              {data.books.map((book, idx) => (
                <div
                  key={`${book.title}-${idx}`}
                  className="grid grid-cols-1 gap-3 border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-4 sm:grid-cols-2"
                >
                  <input
                    className={inputCls}
                    value={book.title}
                    placeholder="Judul Buku"
                    onChange={(e) => {
                      const next = [...data.books];
                      next[idx] = { ...book, title: e.target.value };
                      setData({ ...data, books: next });
                    }}
                  />
                  <input
                    className={inputCls}
                    value={book.year}
                    placeholder="Tahun"
                    onChange={(e) => {
                      const next = [...data.books];
                      next[idx] = { ...book, year: e.target.value };
                      setData({ ...data, books: next });
                    }}
                  />
                  <input
                    className={inputCls}
                    value={book.coverUrl ?? ''}
                    placeholder="Cover A5 URL (/images/book-...jpg)"
                    onChange={(e) => {
                      const next = [...data.books];
                      next[idx] = { ...book, coverUrl: e.target.value };
                      setData({ ...data, books: next });
                    }}
                  />
                  <input
                    className={inputCls}
                    value={book.synopsis.id}
                    placeholder="Sinopsis Singkat (ID)"
                    onChange={(e) => {
                      const next = [...data.books];
                      next[idx] = { ...book, synopsis: { ...book.synopsis, id: e.target.value } };
                      setData({ ...data, books: next });
                    }}
                  />
                </div>
              ))}
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => {
                    const item: BookWork = {
                      year: '2026',
                      title: 'Judul Buku Baru',
                      program: 'SABUKU, SMK Negeri 1 Cianjur',
                      synopsis: { id: 'Sinopsis singkat.', en: 'Short synopsis.' },
                    };
                    setData({ ...data, books: [...data.books, item] });
                  }}
                  className="inline-flex min-h-[44px] cursor-pointer items-center border border-[var(--border-strong)] bg-[var(--bg-primary)] px-4 text-xs font-bold uppercase"
                >
                  + Tambah Buku
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSaveSection('books')}
                  className="inline-flex min-h-[44px] cursor-pointer items-center border border-[var(--accent-fill)] bg-[var(--accent-fill)] px-6 text-xs font-bold uppercase text-[var(--accent-contrast)]"
                >
                  {saving ? 'Saving...' : 'Simpan Books ke Supabase'}
                </button>
              </div>
            </div>
          )}

          {activeTab === 'records' && (
            <div className="space-y-3">
              {data.records.map((rec, idx) => (
                <div
                  key={`${rec.year}-${idx}`}
                  className="grid grid-cols-1 gap-2 border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-3 sm:grid-cols-12"
                >
                  <input
                    className={`${inputCls} sm:col-span-2`}
                    value={rec.year}
                    placeholder="Tahun"
                    onChange={(e) => {
                      const next = [...data.records];
                      next[idx] = { ...rec, year: e.target.value };
                      setData({ ...data, records: next });
                    }}
                  />
                  <select
                    className={`${inputCls} sm:col-span-2`}
                    value={rec.category}
                    onChange={(e) => {
                      const next = [...data.records];
                      next[idx] = {
                        ...rec,
                        category: e.target.value as TrackRecordItem['category'],
                      };
                      setData({ ...data, records: next });
                    }}
                  >
                    <option value="academic">Academic</option>
                    <option value="leadership">Leadership</option>
                    <option value="debate">Debate</option>
                    <option value="speaking">MC</option>
                  </select>
                  <input
                    className={`${inputCls} sm:col-span-4`}
                    value={rec.title.id}
                    placeholder="Prestasi / Peran (ID)"
                    onChange={(e) => {
                      const next = [...data.records];
                      next[idx] = { ...rec, title: { ...rec.title, id: e.target.value } };
                      setData({ ...data, records: next });
                    }}
                  />
                  <input
                    className={`${inputCls} sm:col-span-3`}
                    value={rec.organization.id}
                    placeholder="Instansi"
                    onChange={(e) => {
                      const next = [...data.records];
                      next[idx] = {
                        ...rec,
                        organization: { ...rec.organization, id: e.target.value },
                      };
                      setData({ ...data, records: next });
                    }}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setData({ ...data, records: data.records.filter((_, i) => i !== idx) })
                    }
                    className="min-h-[42px] cursor-pointer border border-[var(--border-strong)] text-xs font-bold uppercase text-[var(--accent)] sm:col-span-1"
                  >
                    Del
                  </button>
                  <input
                    className={`${inputCls} sm:col-span-6`}
                    value={rec.docImageUrl ?? ''}
                    placeholder="URL Foto Dokumentasi / Sertifikat (contoh: /images/docs/toeic.jpg)"
                    onChange={(e) => {
                      const next = [...data.records];
                      next[idx] = { ...rec, docImageUrl: e.target.value };
                      setData({ ...data, records: next });
                    }}
                  />
                  <input
                    className={`${inputCls} sm:col-span-6`}
                    value={rec.docLinkUrl ?? ''}
                    placeholder="Tautan Bukti Eksternal (opsional)"
                    onChange={(e) => {
                      const next = [...data.records];
                      next[idx] = { ...rec, docLinkUrl: e.target.value };
                      setData({ ...data, records: next });
                    }}
                  />
                </div>
              ))}
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => {
                    const item: TrackRecordItem = {
                      year: '2026',
                      category: 'academic',
                      title: { id: 'Prestasi Baru', en: 'New Achievement' },
                      organization: { id: 'Instansi', en: 'Organization' },
                    };
                    setData({ ...data, records: [...data.records, item] });
                  }}
                  className="inline-flex min-h-[44px] cursor-pointer items-center border border-[var(--border-strong)] bg-[var(--bg-primary)] px-4 text-xs font-bold uppercase"
                >
                  + Tambah Catatan
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSaveSection('records')}
                  className="inline-flex min-h-[44px] cursor-pointer items-center border border-[var(--accent-fill)] bg-[var(--accent-fill)] px-6 text-xs font-bold uppercase text-[var(--accent-contrast)]"
                >
                  {saving ? 'Saving...' : 'Simpan Records ke Supabase'}
                </button>
              </div>
            </div>
          )}

          {activeTab === 'inquiries' && (
            <div className="space-y-3">
              {inquiries.length === 0 ? (
                <p className="text-sm text-[var(--text-muted)]">
                  Belum ada brief proyek yang tersimpan di Supabase Postgres.
                </p>
              ) : (
                inquiries.map((inq) => (
                  <div
                    key={inq.id}
                    className="flex flex-col justify-between gap-3 border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-4 sm:flex-row sm:items-start"
                  >
                    <div>
                      <p className="text-sm font-bold text-[var(--text-primary)]">
                        {inq.clientName} ({inq.clientEmail})
                      </p>
                      <p className="font-mono-code mt-0.5 text-xs text-[var(--accent)]">
                        {inq.serviceType} {inq.timelineTarget ? `// ${inq.timelineTarget}` : ''}
                      </p>
                      <p className="mt-2 text-sm text-[var(--text-muted)]">{inq.projectSummary}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteInquiry(inq.id)}
                      className="min-h-[44px] shrink-0 cursor-pointer border border-[var(--border-strong)] px-3.5 text-xs font-bold uppercase text-[var(--accent)]"
                    >
                      Hapus
                    </button>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
