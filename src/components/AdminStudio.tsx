import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  DEFAULT_LAB_CONTENT,
  type BasementProfilePayload,
  type BookWork,
  type GuestbookRecord,
  type ItemType,
  type LabStationKey,
  type LabWorldContentPayload,
  type PortfolioItemRecord,
  type ProfileData,
  type ServiceItem,
  type TrackRecordItem,
  type UnifiedSkillRecord,
} from '../data/portfolio';
import { usePreferences } from '../lib/preferences';
import { parseSpotifyResource } from '../lib/spotify';

type TabKey = 'items' | 'skills' | 'content' | 'guestbook' | 'inquiries';
type EditableContentKey = 'lab' | 'basement' | 'profile' | 'services' | 'books' | 'records';

const LAB_STATION_KEYS: LabStationKey[] = [
  'reactor',
  'periodic',
  'desk',
  'terminal',
  'elevator_l1',
  'elevator_b1',
  'rules',
  'retro',
  'contact',
  'arcade',
];

interface InquiryRow {
  id: number;
  clientName: string;
  clientEmail: string;
  companyOrOrg: string | null;
  serviceType: string;
  timelineTarget: string | null;
  projectSummary: string;
  preferredLocale: string;
  createdAt: string;
}

interface UploadResult {
  imageUrl: string;
  thumbUrl: string | null;
  thumbBytes: number | null;
  thumbUnderTarget: boolean | null;
}

interface AdminStudioProps {
  initialDbConnected: boolean;
}

interface StatusBanner {
  tone: 'ok' | 'error';
  text: string;
}

const EMPTY_ITEM_FORM = {
  id: '',
  slug: '',
  type: 'PROJECT' as ItemType,
  isFeatured: false,
  titleEn: '',
  titleId: '',
  roleEn: '',
  roleId: '',
  descEn: '',
  descId: '',
  techStack: '',
  thumbUrl: '',
  imageUrl: '',
  liveUrl: '',
  repoUrl: '',
  issuedDate: '',
  sortOrder: '0',
};

const EMPTY_SKILL_FORM = {
  id: '',
  name: '',
  symbol: '',
  atomicNumber: '1',
  level: '',
  categoryEn: '',
  categoryId: '',
  summaryEn: '',
  summaryId: '',
  iconKey: '',
  capLabel: '',
  hotkey: '',
  status: 'core' as 'core' | 'learning',
  capBg: '#1c2224',
  capText: '#e4e2d0',
  sortOrder: '0',
};

const EMPTY_BASEMENT: BasementProfilePayload = {
  bioPersonal: { id: '', en: '' },
  rules: [],
  hobbies: [],
  favoriteMovies: [],
  spotifyPlaylistUrl: null,
  playlistTracks: [],
  hologramCutoutUrl: '/images/lanyard-front-2.webp',
  subliminalImageUrl: null,
};

function formatDate(value: string | Date): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString('en-GB', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

async function uploadMediaFile(file: File, mode: 'item' | 'alpha' | 'asset'): Promise<UploadResult> {
  const form = new FormData();
  form.append('file', file);
  form.append('mode', mode);

  const response = await fetch('/api/rashqaaa/upload', {
    method: 'POST',
    body: form,
  });

  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload?.ok) {
    throw new Error(payload?.message || 'Upload failed.');
  }

  return {
    imageUrl: payload.imageUrl,
    thumbUrl: payload.thumbUrl ?? null,
    thumbBytes: payload.thumbBytes ?? null,
    thumbUnderTarget: payload.thumbUnderTarget ?? null,
  };
}

export default function AdminStudio({ initialDbConnected }: AdminStudioProps) {
  const { locale } = usePreferences();
  const [activeTab, setActiveTab] = useState<TabKey>('items');
  const [dbConnected, setDbConnected] = useState(initialDbConnected);
  const [banner, setBanner] = useState<StatusBanner | null>(null);
  const [loading, setLoading] = useState(false);

  // Items state
  const [items, setItems] = useState<PortfolioItemRecord[]>([]);
  const [itemFilter, setItemFilter] = useState<'ALL' | ItemType>('ALL');
  const [itemPage, setItemPage] = useState(1);
  const [itemTotalPages, setItemTotalPages] = useState(1);
  const [itemTotal, setItemTotal] = useState(0);
  const [itemForm, setItemForm] = useState(EMPTY_ITEM_FORM);
  const [itemUploading, setItemUploading] = useState(false);
  const [lastThumbMeta, setLastThumbMeta] = useState<{ bytes: number; under: boolean } | null>(null);

  // Skills state
  const [skills, setSkills] = useState<UnifiedSkillRecord[]>([]);
  const [skillForm, setSkillForm] = useState(EMPTY_SKILL_FORM);

  // Content state
  const [contentKey, setContentKey] = useState<EditableContentKey>('lab');
  const [rawJsonMode, setRawJsonMode] = useState(false);
  const [contentMap, setContentMap] = useState<Record<EditableContentKey, unknown>>({
    lab: DEFAULT_LAB_CONTENT,
    basement: EMPTY_BASEMENT,
    profile: {},
    services: [],
    books: [],
    records: [],
  });
  const [contentJsonText, setContentJsonText] = useState('{}');
  const [labDraft, setLabDraft] = useState<LabWorldContentPayload>(DEFAULT_LAB_CONTENT);
  const [profileDraft, setProfileDraft] = useState<ProfileData | null>(null);
  const [servicesDraft, setServicesDraft] = useState<ServiceItem[]>([]);
  const [booksDraft, setBooksDraft] = useState<BookWork[]>([]);
  const [recordsDraft, setRecordsDraft] = useState<TrackRecordItem[]>([]);
  const [basementDraft, setBasementDraft] = useState<BasementProfilePayload>(EMPTY_BASEMENT);
  const [moviesText, setMoviesText] = useState('');
  const [rulesTextId, setRulesTextId] = useState('');
  const [rulesTextEn, setRulesTextEn] = useState('');
  const [hobbiesTextId, setHobbiesTextId] = useState('');
  const [hobbiesTextEn, setHobbiesTextEn] = useState('');
  const [assetUploading, setAssetUploading] = useState(false);
  const [lastAssetUrl, setLastAssetUrl] = useState('');

  // Guestbook & Inquiries state
  const [guestbookEntries, setGuestbookEntries] = useState<GuestbookRecord[]>([]);
  const [inquiries, setInquiries] = useState<InquiryRow[]>([]);

  const showMessage = useCallback((tone: 'ok' | 'error', text: string) => {
    setBanner({ tone, text });
  }, []);

  const fetchItems = useCallback(async (type = itemFilter, page = itemPage) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/rashqaaa/items?type=${type}&page=${page}&limit=16`);
      if (res.status === 401) {
        window.location.href = '/rashqaaa/login';
        return;
      }
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.message || 'Failed to load items');
      setDbConnected(Boolean(data.dbConnected));
      setItems(data.items ?? []);
      setItemTotal(Number(data.total ?? 0));
      setItemTotalPages(Math.max(1, Number(data.totalPages ?? 1)));
    } catch (error) {
      showMessage('error', error instanceof Error ? error.message : 'Failed to load items.');
    } finally {
      setLoading(false);
    }
  }, [itemFilter, itemPage, showMessage]);

  const fetchSkills = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/rashqaaa/skills');
      if (res.status === 401) {
        window.location.href = '/rashqaaa/login';
        return;
      }
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.message || 'Failed to load skills');
      setDbConnected(Boolean(data.dbConnected));
      setSkills(data.skills ?? []);
    } catch (error) {
      showMessage('error', error instanceof Error ? error.message : 'Failed to load skills.');
    } finally {
      setLoading(false);
    }
  }, [showMessage]);

  const syncBasementEditors = useCallback((payload: BasementProfilePayload) => {
    setBasementDraft({
      ...payload,
      spotifyPlaylistUrl: payload.spotifyPlaylistUrl ?? null,
      playlistTracks: (payload.playlistTracks ?? []).map((t) => ({
        title: t.title ?? '',
        artist: t.artist ?? '',
        spotifyUrl: t.spotifyUrl ?? null,
      })),
    });
    setMoviesText((payload.favoriteMovies ?? []).join('\n'));
    setRulesTextId((payload.rules ?? []).map((r) => r.id).join('\n'));
    setRulesTextEn((payload.rules ?? []).map((r) => r.en).join('\n'));
    setHobbiesTextId((payload.hobbies ?? []).map((h) => h.id).join('\n'));
    setHobbiesTextEn((payload.hobbies ?? []).map((h) => h.en).join('\n'));
  }, []);

  const fetchContent = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/rashqaaa/content');
      if (res.status === 401) {
        window.location.href = '/rashqaaa/login';
        return;
      }
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.message || 'Failed to load content');
      setDbConnected(Boolean(data.dbConnected));
      const loaded = data.data as Record<EditableContentKey, unknown>;
      setContentMap(loaded);
      const labLoaded = (loaded.lab as LabWorldContentPayload) || DEFAULT_LAB_CONTENT;
      setLabDraft({
        ...DEFAULT_LAB_CONTENT,
        ...labLoaded,
        stations: { ...DEFAULT_LAB_CONTENT.stations, ...(labLoaded.stations ?? {}) },
      });
      const basement = (loaded.basement as BasementProfilePayload) || EMPTY_BASEMENT;
      syncBasementEditors(basement);
      if (loaded.profile && typeof loaded.profile === 'object') {
        setProfileDraft(loaded.profile as ProfileData);
      }
      if (Array.isArray(loaded.services)) {
        setServicesDraft(loaded.services as ServiceItem[]);
      }
      if (Array.isArray(loaded.books)) {
        setBooksDraft(loaded.books as BookWork[]);
      }
      if (Array.isArray(loaded.records)) {
        setRecordsDraft(loaded.records as TrackRecordItem[]);
      }
      setContentJsonText(JSON.stringify(loaded[contentKey] ?? {}, null, 2));
    } catch (error) {
      showMessage('error', error instanceof Error ? error.message : 'Failed to load content.');
    } finally {
      setLoading(false);
    }
  }, [contentKey, showMessage, syncBasementEditors]);

  const fetchGuestbook = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/rashqaaa/guestbook');
      if (res.status === 401) {
        window.location.href = '/rashqaaa/login';
        return;
      }
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.message || 'Failed to load guestbook');
      setDbConnected(Boolean(data.dbConnected));
      setGuestbookEntries(data.entries ?? []);
    } catch (error) {
      showMessage('error', error instanceof Error ? error.message : 'Failed to load guestbook.');
    } finally {
      setLoading(false);
    }
  }, [showMessage]);

  const fetchInquiries = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/rashqaaa/inquiries');
      if (res.status === 401) {
        window.location.href = '/rashqaaa/login';
        return;
      }
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.message || 'Failed to load inquiries');
      setDbConnected(Boolean(data.dbConnected));
      setInquiries(data.inquiries ?? []);
    } catch (error) {
      showMessage('error', error instanceof Error ? error.message : 'Failed to load inquiries.');
    } finally {
      setLoading(false);
    }
  }, [showMessage]);

  useEffect(() => {
    if (activeTab === 'items') fetchItems(itemFilter, itemPage);
    if (activeTab === 'skills') fetchSkills();
    if (activeTab === 'content') fetchContent();
    if (activeTab === 'guestbook') fetchGuestbook();
    if (activeTab === 'inquiries') fetchInquiries();
  }, [activeTab, itemFilter, itemPage, fetchItems, fetchSkills, fetchContent, fetchGuestbook, fetchInquiries]);

  const handleSelectContentSection = (nextKey: EditableContentKey) => {
    setContentKey(nextKey);
    if (nextKey === 'basement') {
      syncBasementEditors((contentMap.basement as BasementProfilePayload) || EMPTY_BASEMENT);
    } else if (nextKey === 'lab') {
      const labLoaded = (contentMap.lab as LabWorldContentPayload) || DEFAULT_LAB_CONTENT;
      setLabDraft({
        ...DEFAULT_LAB_CONTENT,
        ...labLoaded,
        stations: { ...DEFAULT_LAB_CONTENT.stations, ...(labLoaded.stations ?? {}) },
      });
    } else if (nextKey === 'profile' && contentMap.profile) {
      setProfileDraft(contentMap.profile as ProfileData);
    } else if (nextKey === 'services' && Array.isArray(contentMap.services)) {
      setServicesDraft(contentMap.services as ServiceItem[]);
    } else if (nextKey === 'books' && Array.isArray(contentMap.books)) {
      setBooksDraft(contentMap.books as BookWork[]);
    } else if (nextKey === 'records' && Array.isArray(contentMap.records)) {
      setRecordsDraft(contentMap.records as TrackRecordItem[]);
    }
    setContentJsonText(JSON.stringify(contentMap[nextKey] ?? {}, null, 2));
  };

  const handleLogout = async () => {
    await fetch('/api/rashqaaa/auth', { method: 'DELETE' });
    window.location.href = '/rashqaaa/login';
  };

  const handleEditItem = (item: PortfolioItemRecord) => {
    setLastThumbMeta(null);
    setItemForm({
      id: item.id,
      slug: item.slug,
      type: item.type,
      isFeatured: item.isFeatured,
      titleEn: item.titleEn,
      titleId: item.titleId,
      roleEn: item.roleEn,
      roleId: item.roleId,
      descEn: item.descEn,
      descId: item.descId,
      techStack: item.techStack.join(', '),
      thumbUrl: item.thumbUrl ?? '',
      imageUrl: item.imageUrl ?? '',
      liveUrl: item.liveUrl ?? '',
      repoUrl: item.repoUrl ?? '',
      issuedDate: item.issuedDate ?? '',
      sortOrder: String(item.sortOrder),
    });
  };

  const handleItemImageUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setItemUploading(true);
    try {
      const result = await uploadMediaFile(file, 'item');
      setItemForm((prev) => ({
        ...prev,
        imageUrl: result.imageUrl,
        thumbUrl: result.thumbUrl ?? prev.thumbUrl,
      }));
      if (result.thumbBytes !== null) {
        setLastThumbMeta({
          bytes: result.thumbBytes,
          under: Boolean(result.thumbUnderTarget),
        });
      }
      showMessage(
        'ok',
        locale === 'id'
          ? 'Gambar HD dan thumbnail WebP berhasil diunggah.'
          : 'HD image and WebP thumbnail uploaded.',
      );
    } catch (error) {
      showMessage('error', error instanceof Error ? error.message : 'Upload failed.');
    } finally {
      setItemUploading(false);
    }
  };

  const handleSaveItem = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const method = itemForm.id ? 'PUT' : 'POST';
    try {
      const res = await fetch('/api/rashqaaa/items', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(itemForm.id ? { id: itemForm.id } : {}),
          slug: itemForm.slug,
          type: itemForm.type,
          isFeatured: itemForm.isFeatured,
          titleEn: itemForm.titleEn,
          titleId: itemForm.titleId,
          roleEn: itemForm.roleEn,
          roleId: itemForm.roleId,
          descEn: itemForm.descEn,
          descId: itemForm.descId,
          techStack: itemForm.techStack
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean),
          thumbUrl: itemForm.thumbUrl || null,
          imageUrl: itemForm.imageUrl || null,
          liveUrl: itemForm.liveUrl || null,
          repoUrl: itemForm.repoUrl || null,
          issuedDate: itemForm.issuedDate || null,
          sortOrder: Number(itemForm.sortOrder) || 0,
        }),
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok || !payload?.ok) {
        throw new Error(payload?.message || 'Failed to save item.');
      }
      showMessage('ok', itemForm.id ? 'Item updated.' : 'Item created.');
      setItemForm(EMPTY_ITEM_FORM);
      setLastThumbMeta(null);
      fetchItems(itemFilter, itemPage);
    } catch (error) {
      showMessage('error', error instanceof Error ? error.message : 'Failed to save item.');
    }
  };

  const handleDeleteItem = async (id: string, label: string) => {
    if (!window.confirm(locale === 'id' ? `Hapus item "${label}"?` : `Delete item "${label}"?`)) {
      return;
    }
    const snapshot = items;
    setItems((prev) => prev.filter((item) => item.id !== id));
    try {
      const res = await fetch('/api/rashqaaa/items', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok || !payload?.ok) throw new Error(payload?.message || 'Delete failed.');
      showMessage('ok', `Deleted "${label}".`);
      if (itemForm.id === id) setItemForm(EMPTY_ITEM_FORM);
      fetchItems(itemFilter, itemPage);
    } catch (error) {
      setItems(snapshot);
      showMessage(
        'error',
        `${error instanceof Error ? error.message : 'Delete failed.'} Restored item list. Check connection or DB config and retry.`,
      );
    }
  };

  const handleEditSkill = (skill: UnifiedSkillRecord) => {
    setSkillForm({
      id: skill.id,
      name: skill.name,
      symbol: skill.symbol,
      atomicNumber: String(skill.atomicNumber),
      level: skill.level === null ? '' : String(skill.level),
      categoryEn: skill.categoryEn,
      categoryId: skill.categoryId,
      summaryEn: skill.summaryEn,
      summaryId: skill.summaryId,
      iconKey: skill.iconKey,
      capLabel: skill.capLabel,
      hotkey: skill.hotkey,
      status: skill.status,
      capBg: skill.capBg,
      capText: skill.capText,
      sortOrder: String(skill.sortOrder),
    });
  };

  const handleSaveSkill = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    try {
      const res = await fetch('/api/rashqaaa/skills', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: skillForm.id,
          name: skillForm.name,
          symbol: skillForm.symbol,
          atomicNumber: Number(skillForm.atomicNumber),
          level: skillForm.level.trim() === '' ? null : Number(skillForm.level),
          categoryEn: skillForm.categoryEn,
          categoryId: skillForm.categoryId,
          summaryEn: skillForm.summaryEn,
          summaryId: skillForm.summaryId,
          iconKey: skillForm.iconKey,
          capLabel: skillForm.capLabel,
          hotkey: skillForm.hotkey,
          status: skillForm.status,
          capBg: skillForm.capBg,
          capText: skillForm.capText,
          sortOrder: Number(skillForm.sortOrder) || 0,
        }),
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok || !payload?.ok) throw new Error(payload?.message || 'Failed to save skill.');
      showMessage('ok', `Saved skill "${skillForm.name}".`);
      setSkillForm({
        ...EMPTY_SKILL_FORM,
        atomicNumber: String(skills.length + 2),
      });
      fetchSkills();
    } catch (error) {
      showMessage('error', error instanceof Error ? error.message : 'Failed to save skill.');
    }
  };

  const handleDeleteSkill = async (id: string, name: string) => {
    if (!window.confirm(locale === 'id' ? `Hapus skill "${name}"?` : `Delete skill "${name}"?`)) {
      return;
    }
    const snapshot = skills;
    setSkills((prev) => prev.filter((skill) => skill.id !== id));
    try {
      const res = await fetch('/api/rashqaaa/skills', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok || !payload?.ok) throw new Error(payload?.message || 'Delete failed.');
      showMessage('ok', `Deleted skill "${name}".`);
      if (skillForm.id === id) setSkillForm(EMPTY_SKILL_FORM);
      fetchSkills();
    } catch (error) {
      setSkills(snapshot);
      showMessage(
        'error',
        `${error instanceof Error ? error.message : 'Delete failed.'} Restored skill list. Check connection or DB config and retry.`,
      );
    }
  };

  const handleContentUpload = async (
    event: ChangeEvent<HTMLInputElement>,
    mode: 'alpha' | 'asset',
    target?: 'hologram' | 'subliminal' | 'generic',
    onUploadedUrl?: (url: string) => void,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setAssetUploading(true);
    try {
      const result = await uploadMediaFile(file, mode);
      if (onUploadedUrl) {
        onUploadedUrl(result.imageUrl);
      } else if (target === 'hologram') {
        setBasementDraft((prev) => ({ ...prev, hologramCutoutUrl: result.imageUrl }));
      } else if (target === 'subliminal') {
        setBasementDraft((prev) => ({ ...prev, subliminalImageUrl: result.imageUrl }));
      } else {
        setLastAssetUrl(result.imageUrl);
      }
      showMessage('ok', `Uploaded (${mode}): ${result.imageUrl}`);
    } catch (error) {
      showMessage('error', error instanceof Error ? error.message : 'Upload failed.');
    } finally {
      setAssetUploading(false);
    }
  };

  const handleSaveContent = async () => {
    let payloadToSave: unknown;
    if (rawJsonMode) {
      try {
        payloadToSave = JSON.parse(contentJsonText);
      } catch {
        showMessage('error', 'Invalid JSON syntax. Fix errors before saving.');
        return;
      }
    } else if (contentKey === 'lab') {
      payloadToSave = labDraft;
    } else if (contentKey === 'profile' && profileDraft) {
      payloadToSave = profileDraft;
    } else if (contentKey === 'services') {
      payloadToSave = servicesDraft;
    } else if (contentKey === 'books') {
      payloadToSave = booksDraft;
    } else if (contentKey === 'records') {
      payloadToSave = recordsDraft;
    } else if (contentKey === 'basement') {
      const idRules = rulesTextId.split('\n').map((s) => s.trim());
      const enRules = rulesTextEn.split('\n').map((s) => s.trim());
      const maxRules = Math.max(idRules.length, enRules.length);
      const rules = [];
      for (let i = 0; i < maxRules; i++) {
        const idVal = idRules[i] || enRules[i] || '';
        const enVal = enRules[i] || idRules[i] || '';
        if (idVal || enVal) rules.push({ id: idVal, en: enVal });
      }

      const idHobbies = hobbiesTextId.split('\n').map((s) => s.trim());
      const enHobbies = hobbiesTextEn.split('\n').map((s) => s.trim());
      const maxHobbies = Math.max(idHobbies.length, enHobbies.length);
      const hobbies = [];
      for (let i = 0; i < maxHobbies; i++) {
        const idVal = idHobbies[i] || enHobbies[i] || '';
        const enVal = enHobbies[i] || idHobbies[i] || '';
        if (idVal || enVal) hobbies.push({ id: idVal, en: enVal });
      }

      const rawSpotifyPlaylist = basementDraft.spotifyPlaylistUrl?.trim() || '';
      if (rawSpotifyPlaylist && !parseSpotifyResource(rawSpotifyPlaylist)) {
        showMessage(
          'error',
          locale === 'id'
            ? 'Link Playlist Spotify tidak valid. Gunakan link open.spotify.com atau URI spotify:...'
            : 'Invalid Spotify playlist URL. Use an open.spotify.com link or spotify: URI.',
        );
        return;
      }

      const playlistTracks = [];
      for (let i = 0; i < (basementDraft.playlistTracks ?? []).length; i++) {
        const track = basementDraft.playlistTracks[i];
        const title = (track.title ?? '').trim();
        const artist = (track.artist ?? '').trim();
        const rawTrackUrl = (track.spotifyUrl ?? '').trim();
        if (!title && !artist && !rawTrackUrl) continue;
        if (rawTrackUrl && !parseSpotifyResource(rawTrackUrl)) {
          showMessage(
            'error',
            locale === 'id'
              ? `Link Spotify lagu #${i + 1} tidak valid. Gunakan link https://open.spotify.com/track/...`
              : `Invalid Spotify URL on track #${i + 1}. Use a https://open.spotify.com/track/... link.`,
          );
          return;
        }
        const canonicalTrackUrl = rawTrackUrl
          ? parseSpotifyResource(rawTrackUrl)!.canonicalUrl
          : null;
        playlistTracks.push({
          title: title || artist || `Track ${i + 1}`,
          artist: artist || 'Unknown',
          spotifyUrl: canonicalTrackUrl,
        });
      }

      const canonicalPlaylistUrl = rawSpotifyPlaylist
        ? parseSpotifyResource(rawSpotifyPlaylist)!.canonicalUrl
        : null;

      payloadToSave = {
        ...basementDraft,
        rules,
        hobbies,
        favoriteMovies: moviesText
          .split('\n')
          .map((m) => m.trim())
          .filter(Boolean),
        spotifyPlaylistUrl: canonicalPlaylistUrl,
        playlistTracks,
        subliminalImageUrl: basementDraft.subliminalImageUrl?.trim() || null,
      };
    } else {
      try {
        payloadToSave = JSON.parse(contentJsonText);
      } catch {
        showMessage('error', 'Invalid JSON syntax. Fix errors before saving.');
        return;
      }
    }

    try {
      const res = await fetch('/api/rashqaaa/content', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sectionKey: contentKey, payload: payloadToSave }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) throw new Error(data?.message || 'Save failed.');
      setContentMap((prev) => ({ ...prev, [contentKey]: payloadToSave }));
      setContentJsonText(JSON.stringify(payloadToSave, null, 2));
      showMessage('ok', `Saved "${contentKey}" content.`);
    } catch (error) {
      showMessage('error', error instanceof Error ? error.message : 'Save failed.');
    }
  };

  const handleDeleteGuestbook = async (id: string) => {
    if (!window.confirm(locale === 'id' ? 'Hapus entri buku tamu ini?' : 'Delete this guestbook entry?')) {
      return;
    }
    const snapshot = guestbookEntries;
    setGuestbookEntries((prev) => prev.filter((entry) => entry.id !== id));
    try {
      const res = await fetch('/api/rashqaaa/guestbook', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok || !payload?.ok) throw new Error(payload?.message || 'Delete failed.');
      showMessage('ok', 'Guestbook entry deleted.');
    } catch (error) {
      setGuestbookEntries(snapshot);
      showMessage(
        'error',
        `${error instanceof Error ? error.message : 'Delete failed.'} Restored guestbook entry. Retry when online.`,
      );
    }
  };

  const handleDeleteInquiry = async (id: number) => {
    if (!window.confirm(locale === 'id' ? 'Hapus brief proyek ini?' : 'Delete this project inquiry?')) {
      return;
    }
    const snapshot = inquiries;
    setInquiries((prev) => prev.filter((row) => row.id !== id));
    try {
      const res = await fetch('/api/rashqaaa/inquiries', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok || !payload?.ok) throw new Error(payload?.message || 'Delete failed.');
      showMessage('ok', 'Inquiry deleted.');
    } catch (error) {
      setInquiries(snapshot);
      showMessage(
        'error',
        `${error instanceof Error ? error.message : 'Delete failed.'} Restored inquiry row. Retry when online.`,
      );
    }
  };

  const tabs: Array<{ key: TabKey; label: string }> = [
    { key: 'items', label: locale === 'id' ? 'Item Portofolio' : 'Items' },
    { key: 'skills', label: locale === 'id' ? 'Skill Terpadu' : 'Skills' },
    { key: 'content', label: locale === 'id' ? 'Konten & Basement' : 'Content' },
    { key: 'guestbook', label: locale === 'id' ? 'Buku Tamu' : 'Guestbook' },
    { key: 'inquiries', label: locale === 'id' ? 'Brief Proyek' : 'Inquiries' },
  ];

  const inputClass =
    'mt-1 min-h-[42px] w-full border border-[var(--border-strong)] bg-[var(--bg-primary)] px-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]';
  const textareaClass =
    'mt-1 w-full border border-[var(--border-strong)] bg-[var(--bg-primary)] p-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]';
  const labelClass = 'block text-xs font-semibold uppercase tracking-wide text-[var(--text-primary)]';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
        <div>
          <h1 className="font-poster poster-slant text-4xl uppercase text-[var(--text-primary)]">
            Admin Studio
          </h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            {dbConnected
              ? locale === 'id'
                ? 'Terhubung ke database Postgres.'
                : 'Connected to Postgres database.'
              : locale === 'id'
              ? 'DATABASE_URL belum diatur. Menampilkan data default (baca saja).'
              : 'DATABASE_URL not configured. Showing read-only seed defaults.'}
          </p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex min-h-[44px] cursor-pointer items-center border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-xs font-bold uppercase text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent-ink)]"
        >
          {locale === 'id' ? 'Keluar' : 'Sign Out'}
        </button>
      </div>

      <div
        role="tablist"
        aria-label="Admin sections"
        className="flex flex-wrap gap-2 border-b border-[var(--border-subtle)] pb-4"
      >
        {tabs.map((tab) => {
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setBanner(null);
                setActiveTab(tab.key);
              }}
              className={`inline-flex min-h-[42px] cursor-pointer items-center border px-4 text-xs font-bold tracking-wider uppercase transition-colors ${
                active
                  ? 'border-[var(--accent-fill)] bg-[var(--accent-fill)] text-[var(--accent-contrast)]'
                  : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent)]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <p className="font-mono-code text-[11px] leading-relaxed text-[var(--text-muted)]">
        {locale === 'id'
          ? 'Sinkronisasi: Items -> Pro Works + Spiral Reaktor + Meja Eksperimen | Skills -> Keyboard 3D + Papan Periodik | Content: Lab -> label & papan 3D | Content: Basement -> Aturan, Hobi, Film, Playlist, Hologram | Guestbook -> Bilik Kontak B1.'
          : 'Sync map: Items -> Pro Works + Reactor Spiral + Experiment Desk | Skills -> 3D Keyboard + Periodic Board | Content: Lab -> 3D signs & station labels | Content: Basement -> Rules, Hobbies, Movies, Playlist, Hologram | Guestbook -> B1 Contact Booth.'}
      </p>

      {banner && (
        <div
          role={banner.tone === 'error' ? 'alert' : 'status'}
          className={`flex items-center justify-between gap-4 border px-4 py-3 text-sm ${
            banner.tone === 'error'
              ? 'border-[var(--accent)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
              : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
          }`}
        >
          <span>{banner.text}</span>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="cursor-pointer text-xs font-semibold uppercase underline underline-offset-2"
          >
            {locale === 'id' ? 'Tutup' : 'Dismiss'}
          </button>
        </div>
      )}

      {loading && (
        <div role="status" aria-label={locale === 'id' ? 'Memuat data' : 'Loading data'} className="space-y-2.5 border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          {[0, 1, 2].map((k) => (
            <div key={k} className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="skeleton-block h-10 w-14 shrink-0" />
                <div className="space-y-1.5">
                  <div className="skeleton-block h-3.5 w-40" />
                  <div className="skeleton-block h-3 w-24" />
                </div>
              </div>
              <div className="skeleton-block h-8 w-20" />
            </div>
          ))}
        </div>
      )}

      {activeTab === 'items' && (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {(['ALL', 'PROJECT', 'CERTIFICATE'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      setItemFilter(t);
                      setItemPage(1);
                    }}
                    className={`min-h-[36px] cursor-pointer border px-3 text-xs font-semibold uppercase ${
                      itemFilter === t
                        ? 'border-[var(--accent-fill)] bg-[var(--accent-fill)] text-[var(--accent-contrast)]'
                        : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
              <span className="font-mono-code text-xs tabular-nums text-[var(--text-muted)]">
                {itemTotal} total
              </span>
            </div>

            {items.length === 0 ? (
              <div className="closure-frame flex flex-wrap items-center justify-between gap-3 border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-sm text-[var(--text-muted)]">
                <span>
                  {locale === 'id' ? 'Belum ada item pada filter ini.' : 'No items match this filter.'}
                </span>
                {itemFilter !== 'ALL' && (
                  <button
                    type="button"
                    onClick={() => {
                      setItemFilter('ALL');
                      setItemPage(1);
                    }}
                    className="min-h-[38px] cursor-pointer bg-[var(--accent-fill)] px-3 text-xs font-bold uppercase text-[var(--accent-contrast)]"
                  >
                    {locale === 'id' ? 'Tampilkan Semua' : 'Show All'}
                  </button>
                )}
              </div>
            ) : (
              <ul className="divide-y divide-[var(--border-subtle)] border border-[var(--border-strong)] bg-[var(--bg-surface)]">
                {items.map((item) => (
                  <li key={item.id} className="flex items-start justify-between gap-3 p-3.5">
                    <div className="flex min-w-0 items-start gap-3">
                      {item.thumbUrl ? (
                        <img
                          src={item.thumbUrl}
                          alt={item.titleEn}
                          className="h-12 w-16 shrink-0 border border-[var(--border-subtle)] object-cover"
                        />
                      ) : (
                        <div className="flex h-12 w-16 shrink-0 items-center justify-center border border-[var(--border-subtle)] bg-[var(--bg-primary)] text-[10px] font-semibold text-[var(--text-muted)]">
                          {item.type === 'PROJECT' ? 'PRJ' : 'CRT'}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                          {locale === 'id' ? item.titleId : item.titleEn}
                        </p>
                        <p className="font-mono-code text-[11px] text-[var(--text-muted)]">
                          {item.type} · #{item.sortOrder}
                          {item.isFeatured ? ' · FEATURED' : ''}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleEditItem(item)}
                        className="min-h-[34px] cursor-pointer border border-[var(--border-strong)] px-2.5 text-xs font-semibold uppercase text-[var(--text-primary)] hover:border-[var(--accent)]"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteItem(item.id, item.titleEn)}
                        className="min-h-[34px] cursor-pointer border border-[var(--border-subtle)] px-2.5 text-xs font-semibold uppercase text-[var(--accent)] hover:border-[var(--accent)]"
                      >
                        Del
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <div className="flex items-center justify-between text-xs">
              <button
                type="button"
                disabled={itemPage <= 1}
                onClick={() => setItemPage((p) => Math.max(1, p - 1))}
                className="min-h-[36px] cursor-pointer border border-[var(--border-strong)] px-3 uppercase disabled:opacity-40"
              >
                Prev
              </button>
              <span className="font-mono-code tabular-nums text-[var(--text-muted)]">
                {itemPage} / {itemTotalPages}
              </span>
              <button
                type="button"
                disabled={itemPage >= itemTotalPages}
                onClick={() => setItemPage((p) => Math.min(itemTotalPages, p + 1))}
                className="min-h-[36px] cursor-pointer border border-[var(--border-strong)] px-3 uppercase disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>

          <form
            onSubmit={handleSaveItem}
            className="space-y-4 border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 lg:col-span-7"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-industrial text-lg font-bold uppercase text-[var(--text-primary)]">
                {itemForm.id ? 'Edit Item' : 'New Portfolio Item'}
              </h2>
              {itemForm.id && (
                <button
                  type="button"
                  onClick={() => {
                    setItemForm(EMPTY_ITEM_FORM);
                    setLastThumbMeta(null);
                  }}
                  className="cursor-pointer text-xs font-semibold uppercase underline underline-offset-2"
                >
                  Clear
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="item-type" className={labelClass}>Type</label>
                <select
                  id="item-type"
                  value={itemForm.type}
                  onChange={(e) => setItemForm((p) => ({ ...p, type: e.target.value as ItemType }))}
                  className={inputClass}
                >
                  <option value="PROJECT">PROJECT</option>
                  <option value="CERTIFICATE">CERTIFICATE</option>
                </select>
              </div>
              <div>
                <label htmlFor="item-slug" className={labelClass}>Slug</label>
                <input
                  id="item-slug"
                  type="text"
                  value={itemForm.slug}
                  onChange={(e) => setItemForm((p) => ({ ...p, slug: e.target.value }))}
                  placeholder="auto-from-title"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="item-sort" className={labelClass}>Sort Order</label>
                <input
                  id="item-sort"
                  type="number"
                  value={itemForm.sortOrder}
                  onChange={(e) => setItemForm((p) => ({ ...p, sortOrder: e.target.value }))}
                  className={`${inputClass} tabular-nums`}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="item-title-en" className={labelClass}>Title (EN) *</label>
                <input
                  id="item-title-en"
                  type="text"
                  required
                  value={itemForm.titleEn}
                  onChange={(e) => setItemForm((p) => ({ ...p, titleEn: e.target.value }))}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="item-title-id" className={labelClass}>Title (ID) *</label>
                <input
                  id="item-title-id"
                  type="text"
                  required
                  value={itemForm.titleId}
                  onChange={(e) => setItemForm((p) => ({ ...p, titleId: e.target.value }))}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="item-role-en" className={labelClass}>Role / Issuer (EN)</label>
                <input
                  id="item-role-en"
                  type="text"
                  value={itemForm.roleEn}
                  onChange={(e) => setItemForm((p) => ({ ...p, roleEn: e.target.value }))}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="item-role-id" className={labelClass}>Role / Issuer (ID)</label>
                <input
                  id="item-role-id"
                  type="text"
                  value={itemForm.roleId}
                  onChange={(e) => setItemForm((p) => ({ ...p, roleId: e.target.value }))}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="item-desc-en" className={labelClass}>Description (EN)</label>
                <textarea
                  id="item-desc-en"
                  rows={3}
                  value={itemForm.descEn}
                  onChange={(e) => setItemForm((p) => ({ ...p, descEn: e.target.value }))}
                  className={textareaClass}
                />
              </div>
              <div>
                <label htmlFor="item-desc-id" className={labelClass}>Description (ID)</label>
                <textarea
                  id="item-desc-id"
                  rows={3}
                  value={itemForm.descId}
                  onChange={(e) => setItemForm((p) => ({ ...p, descId: e.target.value }))}
                  className={textareaClass}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="item-stack" className={labelClass}>Tech Stack (comma separated)</label>
                <input
                  id="item-stack"
                  type="text"
                  value={itemForm.techStack}
                  onChange={(e) => setItemForm((p) => ({ ...p, techStack: e.target.value }))}
                  placeholder="TypeScript, Astro, Postgres"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="item-date" className={labelClass}>Issued Date (optional)</label>
                <input
                  id="item-date"
                  type="date"
                  value={itemForm.issuedDate}
                  onChange={(e) => setItemForm((p) => ({ ...p, issuedDate: e.target.value }))}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="item-live" className={labelClass}>Live URL</label>
                <input
                  id="item-live"
                  type="url"
                  value={itemForm.liveUrl}
                  onChange={(e) => setItemForm((p) => ({ ...p, liveUrl: e.target.value }))}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="item-repo" className={labelClass}>Repo URL</label>
                <input
                  id="item-repo"
                  type="url"
                  value={itemForm.repoUrl}
                  onChange={(e) => setItemForm((p) => ({ ...p, repoUrl: e.target.value }))}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="space-y-3 border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label htmlFor="item-file-upload" className={labelClass}>
                  Dual WebP Upload (HD + &lt;25 KB 300px thumb)
                </label>
                <input
                  id="item-file-upload"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  disabled={itemUploading}
                  onChange={handleItemImageUpload}
                  className="text-xs text-[var(--text-primary)] file:mr-3 file:cursor-pointer file:border file:border-[var(--border-strong)] file:bg-[var(--bg-surface)] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:uppercase"
                />
              </div>

              {itemUploading && <p className="text-xs text-[var(--text-muted)]">Compressing and uploading...</p>}
              {lastThumbMeta && (
                <p className="font-mono-code text-xs tabular-nums text-[var(--text-muted)]">
                  Thumbnail: {(lastThumbMeta.bytes / 1024).toFixed(1)} KB{' '}
                  {lastThumbMeta.under ? '(under 25 KB target)' : '(minimum quality floor reached)'}
                </p>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="item-hd-url" className={labelClass}>HD Image URL</label>
                  <input
                    id="item-hd-url"
                    type="text"
                    value={itemForm.imageUrl}
                    onChange={(e) => setItemForm((p) => ({ ...p, imageUrl: e.target.value }))}
                    className={inputClass}
                  />
                  {itemForm.imageUrl && (
                    <img
                      src={itemForm.imageUrl}
                      alt="HD preview"
                      className="mt-2 max-h-28 w-auto border border-[var(--border-subtle)] object-contain"
                    />
                  )}
                </div>
                <div>
                  <label htmlFor="item-thumb-url" className={labelClass}>Thumbnail URL (3D)</label>
                  <input
                    id="item-thumb-url"
                    type="text"
                    value={itemForm.thumbUrl}
                    onChange={(e) => setItemForm((p) => ({ ...p, thumbUrl: e.target.value }))}
                    className={inputClass}
                  />
                  {itemForm.thumbUrl && (
                    <img
                      src={itemForm.thumbUrl}
                      alt="Thumbnail preview"
                      className="mt-2 max-h-28 w-auto border border-[var(--border-subtle)] object-contain"
                    />
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
              <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-[var(--text-primary)]">
                <input
                  type="checkbox"
                  checked={itemForm.isFeatured}
                  onChange={(e) => setItemForm((p) => ({ ...p, isFeatured: e.target.checked }))}
                  className="h-4 w-4 accent-[var(--accent-fill)]"
                />
                <span>Featured on Experiment Desk &amp; Pro Page</span>
              </label>
              <button
                type="submit"
                className="inline-flex min-h-[44px] cursor-pointer items-center border border-[var(--accent-fill)] bg-[var(--accent-fill)] px-6 text-xs font-bold tracking-wider uppercase text-[var(--accent-contrast)]"
              >
                {itemForm.id ? 'Update Item' : 'Create Item'}
              </button>
            </div>
          </form>
        </div>
      )}

      {activeTab === 'skills' && (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <ul className="divide-y divide-[var(--border-subtle)] border border-[var(--border-strong)] bg-[var(--bg-surface)] lg:col-span-5">
            {skills.map((skill) => (
              <li key={skill.id} className="flex items-center justify-between gap-3 p-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div
                    className="flex h-11 w-11 shrink-0 flex-col items-center justify-center border border-[var(--border-strong)] font-bold leading-none"
                    style={{ backgroundColor: skill.capBg, color: skill.capText }}
                  >
                    <span className="font-mono-code text-[9px] tabular-nums opacity-80">
                      {skill.atomicNumber}
                    </span>
                    <span className="text-sm">{skill.symbol}</span>
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                      {skill.name}
                    </p>
                    <p className="font-mono-code text-[11px] tabular-nums text-[var(--text-muted)]">
                      [{skill.capLabel}] · {skill.status}
                      {skill.level !== null ? ` · ${skill.level}/100` : ''}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleEditSkill(skill)}
                    className="min-h-[34px] cursor-pointer border border-[var(--border-strong)] px-2.5 text-xs font-semibold uppercase"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteSkill(skill.id, skill.name)}
                    className="min-h-[34px] cursor-pointer border border-[var(--border-subtle)] px-2.5 text-xs font-semibold uppercase text-[var(--accent)]"
                  >
                    Del
                  </button>
                </div>
              </li>
            ))}
          </ul>

          <form
            onSubmit={handleSaveSkill}
            className="space-y-4 border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 lg:col-span-7"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-industrial text-lg font-bold uppercase text-[var(--text-primary)]">
                Unified Skill Editor
              </h2>
              <button
                type="button"
                onClick={() => setSkillForm(EMPTY_SKILL_FORM)}
                className="cursor-pointer text-xs font-semibold uppercase underline underline-offset-2"
              >
                New
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
              <div>
                <label htmlFor="skill-id" className={labelClass}>ID *</label>
                <input
                  id="skill-id"
                  type="text"
                  required
                  value={skillForm.id}
                  onChange={(e) => setSkillForm((p) => ({ ...p, id: e.target.value }))}
                  placeholder="ts"
                  className={inputClass}
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="skill-name" className={labelClass}>Name *</label>
                <input
                  id="skill-name"
                  type="text"
                  required
                  value={skillForm.name}
                  onChange={(e) => setSkillForm((p) => ({ ...p, name: e.target.value }))}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="skill-symbol" className={labelClass}>Symbol *</label>
                <input
                  id="skill-symbol"
                  type="text"
                  required
                  maxLength={8}
                  value={skillForm.symbol}
                  onChange={(e) => setSkillForm((p) => ({ ...p, symbol: e.target.value }))}
                  placeholder="Ts"
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
              <div>
                <label htmlFor="skill-atomic" className={labelClass}>Atomic # *</label>
                <input
                  id="skill-atomic"
                  type="number"
                  required
                  min={1}
                  value={skillForm.atomicNumber}
                  onChange={(e) => setSkillForm((p) => ({ ...p, atomicNumber: e.target.value }))}
                  className={`${inputClass} tabular-nums`}
                />
              </div>
              <div>
                <label htmlFor="skill-level" className={labelClass}>Level (1-100)</label>
                <input
                  id="skill-level"
                  type="number"
                  min={1}
                  max={100}
                  value={skillForm.level}
                  onChange={(e) => setSkillForm((p) => ({ ...p, level: e.target.value }))}
                  placeholder="unset"
                  className={`${inputClass} tabular-nums`}
                />
              </div>
              <div>
                <label htmlFor="skill-status" className={labelClass}>Status</label>
                <select
                  id="skill-status"
                  value={skillForm.status}
                  onChange={(e) =>
                    setSkillForm((p) => ({ ...p, status: e.target.value as 'core' | 'learning' }))
                  }
                  className={inputClass}
                >
                  <option value="core">core</option>
                  <option value="learning">learning</option>
                </select>
              </div>
              <div>
                <label htmlFor="skill-sort" className={labelClass}>Sort Order</label>
                <input
                  id="skill-sort"
                  type="number"
                  value={skillForm.sortOrder}
                  onChange={(e) => setSkillForm((p) => ({ ...p, sortOrder: e.target.value }))}
                  className={`${inputClass} tabular-nums`}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="skill-cat-en" className={labelClass}>Category (EN)</label>
                <input
                  id="skill-cat-en"
                  type="text"
                  value={skillForm.categoryEn}
                  onChange={(e) => setSkillForm((p) => ({ ...p, categoryEn: e.target.value }))}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="skill-cat-id" className={labelClass}>Category (ID)</label>
                <input
                  id="skill-cat-id"
                  type="text"
                  value={skillForm.categoryId}
                  onChange={(e) => setSkillForm((p) => ({ ...p, categoryId: e.target.value }))}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="skill-sum-en" className={labelClass}>Summary (EN)</label>
                <textarea
                  id="skill-sum-en"
                  rows={2}
                  value={skillForm.summaryEn}
                  onChange={(e) => setSkillForm((p) => ({ ...p, summaryEn: e.target.value }))}
                  className={textareaClass}
                />
              </div>
              <div>
                <label htmlFor="skill-sum-id" className={labelClass}>Summary (ID)</label>
                <textarea
                  id="skill-sum-id"
                  rows={2}
                  value={skillForm.summaryId}
                  onChange={(e) => setSkillForm((p) => ({ ...p, summaryId: e.target.value }))}
                  className={textareaClass}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
              <div>
                <label htmlFor="skill-icon" className={labelClass}>Icon Key</label>
                <input
                  id="skill-icon"
                  type="text"
                  value={skillForm.iconKey}
                  onChange={(e) => setSkillForm((p) => ({ ...p, iconKey: e.target.value }))}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="skill-cap" className={labelClass}>Cap Label</label>
                <input
                  id="skill-cap"
                  type="text"
                  value={skillForm.capLabel}
                  onChange={(e) => setSkillForm((p) => ({ ...p, capLabel: e.target.value }))}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="skill-hotkey" className={labelClass}>Hotkey</label>
                <input
                  id="skill-hotkey"
                  type="text"
                  maxLength={8}
                  value={skillForm.hotkey}
                  onChange={(e) => setSkillForm((p) => ({ ...p, hotkey: e.target.value }))}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="skill-bg" className={labelClass}>Cap BG</label>
                <input
                  id="skill-bg"
                  type="text"
                  value={skillForm.capBg}
                  onChange={(e) => setSkillForm((p) => ({ ...p, capBg: e.target.value }))}
                  className={`${inputClass} font-mono-code`}
                />
              </div>
              <div>
                <label htmlFor="skill-text" className={labelClass}>Cap Text</label>
                <input
                  id="skill-text"
                  type="text"
                  value={skillForm.capText}
                  onChange={(e) => setSkillForm((p) => ({ ...p, capText: e.target.value }))}
                  className={`${inputClass} font-mono-code`}
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                className="inline-flex min-h-[44px] cursor-pointer items-center border border-[var(--accent-fill)] bg-[var(--accent-fill)] px-6 text-xs font-bold tracking-wider uppercase text-[var(--accent-contrast)]"
              >
                Save Skill
              </button>
            </div>
          </form>
        </div>
      )}

      {activeTab === 'content' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2">
              {(['lab', 'basement', 'profile', 'services', 'books', 'records'] as EditableContentKey[]).map(
                (key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleSelectContentSection(key)}
                    className={`min-h-[38px] cursor-pointer border px-3.5 text-xs font-bold uppercase ${
                      contentKey === key
                        ? 'border-[var(--accent-fill)] bg-[var(--accent-fill)] text-[var(--accent-contrast)]'
                        : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                    }`}
                  >
                    {key}
                  </button>
                ),
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                setRawJsonMode((prev) => {
                  const next = !prev;
                  if (next) {
                    const current =
                      contentKey === 'lab'
                        ? labDraft
                        : contentKey === 'basement'
                          ? basementDraft
                          : contentKey === 'profile'
                            ? profileDraft
                            : contentKey === 'services'
                              ? servicesDraft
                              : contentKey === 'books'
                                ? booksDraft
                                : recordsDraft;
                    setContentJsonText(JSON.stringify(current ?? {}, null, 2));
                  }
                  return next;
                });
              }}
              className="font-mono-code min-h-[38px] cursor-pointer border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-[11px] font-semibold uppercase text-[var(--text-primary)] hover:border-[var(--accent)]"
            >
              {rawJsonMode ? 'Form Mode' : 'Raw JSON'}
            </button>
          </div>

          <div className="space-y-5 border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5">
            {rawJsonMode ? (
              <div>
                <label htmlFor="content-json" className={labelClass}>
                  {contentKey} JSON Payload
                </label>
                <textarea
                  id="content-json"
                  rows={20}
                  value={contentJsonText}
                  onChange={(e) => setContentJsonText(e.target.value)}
                  className={`${textareaClass} font-mono-code text-xs`}
                />
              </div>
            ) : contentKey === 'lab' ? (
              <div className="space-y-6">
                <div>
                  <h3 className="font-industrial text-sm font-bold uppercase text-[var(--text-primary)]">
                    {locale === 'id' ? 'Label Lantai & Papan 3D' : 'Floor Badges & 3D Signage'}
                  </h3>
                  <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <div>
                      <label htmlFor="lab-superlab-badge" className={labelClass}>Superlab Badge (L1)</label>
                      <input id="lab-superlab-badge" type="text" value={labDraft.superlabBadge} onChange={(e) => setLabDraft((p) => ({ ...p, superlabBadge: e.target.value }))} className={inputClass} />
                    </div>
                    <div>
                      <label htmlFor="lab-basement-badge" className={labelClass}>Basement Badge (B1)</label>
                      <input id="lab-basement-badge" type="text" value={labDraft.basementBadge} onChange={(e) => setLabDraft((p) => ({ ...p, basementBadge: e.target.value }))} className={inputClass} />
                    </div>
                    <div>
                      <label htmlFor="lab-periodic-title" className={labelClass}>Periodic Board Title</label>
                      <input id="lab-periodic-title" type="text" value={labDraft.periodicBoardTitle} onChange={(e) => setLabDraft((p) => ({ ...p, periodicBoardTitle: e.target.value }))} className={inputClass} />
                    </div>
                    <div>
                      <label htmlFor="lab-term-id" className={labelClass}>Terminal Header (ID)</label>
                      <input id="lab-term-id" type="text" value={labDraft.terminalHeader.id} onChange={(e) => setLabDraft((p) => ({ ...p, terminalHeader: { ...p.terminalHeader, id: e.target.value } }))} className={inputClass} />
                    </div>
                    <div>
                      <label htmlFor="lab-term-en" className={labelClass}>Terminal Header (EN)</label>
                      <input id="lab-term-en" type="text" value={labDraft.terminalHeader.en} onChange={(e) => setLabDraft((p) => ({ ...p, terminalHeader: { ...p.terminalHeader, en: e.target.value } }))} className={inputClass} />
                    </div>
                    <div>
                      <label htmlFor="lab-elev-title" className={labelClass}>Elevator Sign Title</label>
                      <input id="lab-elev-title" type="text" value={labDraft.elevatorTitle} onChange={(e) => setLabDraft((p) => ({ ...p, elevatorTitle: e.target.value }))} className={inputClass} />
                    </div>
                    <div>
                      <label htmlFor="lab-elev-sub" className={labelClass}>Elevator Sign Subtitle</label>
                      <input id="lab-elev-sub" type="text" value={labDraft.elevatorSubtitle} onChange={(e) => setLabDraft((p) => ({ ...p, elevatorSubtitle: e.target.value }))} className={inputClass} />
                    </div>
                    <div>
                      <label htmlFor="lab-neon-title" className={labelClass}>Basement Neon Title</label>
                      <input id="lab-neon-title" type="text" value={labDraft.basementNeonTitle} onChange={(e) => setLabDraft((p) => ({ ...p, basementNeonTitle: e.target.value }))} className={inputClass} />
                    </div>
                    <div>
                      <label htmlFor="lab-neon-sub" className={labelClass}>Basement Neon Subtitle</label>
                      <input id="lab-neon-sub" type="text" value={labDraft.basementNeonSubtitle} onChange={(e) => setLabDraft((p) => ({ ...p, basementNeonSubtitle: e.target.value }))} className={inputClass} />
                    </div>
                    <div>
                      <label htmlFor="lab-rules-id" className={labelClass}>Rules Wall Title (ID)</label>
                      <input id="lab-rules-id" type="text" value={labDraft.rulesWallTitle.id} onChange={(e) => setLabDraft((p) => ({ ...p, rulesWallTitle: { ...p.rulesWallTitle, id: e.target.value } }))} className={inputClass} />
                    </div>
                    <div>
                      <label htmlFor="lab-rules-en" className={labelClass}>Rules Wall Title (EN)</label>
                      <input id="lab-rules-en" type="text" value={labDraft.rulesWallTitle.en} onChange={(e) => setLabDraft((p) => ({ ...p, rulesWallTitle: { ...p.rulesWallTitle, en: e.target.value } }))} className={inputClass} />
                    </div>
                    <div>
                      <label htmlFor="lab-arcade-title" className={labelClass}>Arcade Modal Title</label>
                      <input id="lab-arcade-title" type="text" value={labDraft.arcadeTitle} onChange={(e) => setLabDraft((p) => ({ ...p, arcadeTitle: e.target.value }))} className={inputClass} />
                    </div>
                    <div>
                      <label htmlFor="lab-arcade-prompt" className={labelClass}>Arcade Screen Prompt</label>
                      <input id="lab-arcade-prompt" type="text" value={labDraft.arcadeScreenPrompt} onChange={(e) => setLabDraft((p) => ({ ...p, arcadeScreenPrompt: e.target.value }))} className={inputClass} />
                    </div>
                    <div>
                      <label htmlFor="lab-bag-label" className={labelClass}>Heavy Bag Counter Label</label>
                      <input id="lab-bag-label" type="text" value={labDraft.heavyBagLabel} onChange={(e) => setLabDraft((p) => ({ ...p, heavyBagLabel: e.target.value }))} className={inputClass} />
                    </div>
                    <div>
                      <label htmlFor="lab-karen-l1" className={labelClass}>Karen CRT Label (L1)</label>
                      <input id="lab-karen-l1" type="text" value={labDraft.karenSuperlabLabel} onChange={(e) => setLabDraft((p) => ({ ...p, karenSuperlabLabel: e.target.value }))} className={inputClass} />
                    </div>
                    <div>
                      <label htmlFor="lab-karen-b1" className={labelClass}>Karen CRT Label (B1)</label>
                      <input id="lab-karen-b1" type="text" value={labDraft.karenBasementLabel} onChange={(e) => setLabDraft((p) => ({ ...p, karenBasementLabel: e.target.value }))} className={inputClass} />
                    </div>
                  </div>
                </div>

                <div className="border-t border-[var(--border-subtle)] pt-5">
                  <h3 className="font-industrial text-sm font-bold uppercase text-[var(--text-primary)]">
                    {locale === 'id' ? 'Nama & Petunjuk 10 Stasiun (L1 & B1)' : '10 Station Labels & Action Hints (L1 & B1)'}
                  </h3>
                  <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
                    {LAB_STATION_KEYS.map((stKey) => {
                      const st = labDraft.stations[stKey] ?? DEFAULT_LAB_CONTENT.stations[stKey];
                      return (
                        <div key={stKey} className="space-y-2 border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-3.5">
                          <p className="font-mono-code text-[11px] font-bold uppercase text-[var(--accent-ink)]">
                            {stKey}
                          </p>
                          <div className="grid grid-cols-2 gap-2">
                            <input
                              type="text"
                              aria-label={`${stKey} label ID`}
                              placeholder="Label (ID)"
                              value={st.label.id}
                              onChange={(e) =>
                                setLabDraft((p) => ({
                                  ...p,
                                  stations: {
                                    ...p.stations,
                                    [stKey]: { ...st, label: { ...st.label, id: e.target.value } },
                                  },
                                }))
                              }
                              className={inputClass}
                            />
                            <input
                              type="text"
                              aria-label={`${stKey} label EN`}
                              placeholder="Label (EN)"
                              value={st.label.en}
                              onChange={(e) =>
                                setLabDraft((p) => ({
                                  ...p,
                                  stations: {
                                    ...p.stations,
                                    [stKey]: { ...st, label: { ...st.label, en: e.target.value } },
                                  },
                                }))
                              }
                              className={inputClass}
                            />
                            <input
                              type="text"
                              aria-label={`${stKey} hint ID`}
                              placeholder="Hint (ID)"
                              value={st.actionHint.id}
                              onChange={(e) =>
                                setLabDraft((p) => ({
                                  ...p,
                                  stations: {
                                    ...p.stations,
                                    [stKey]: {
                                      ...st,
                                      actionHint: { ...st.actionHint, id: e.target.value },
                                    },
                                  },
                                }))
                              }
                              className={inputClass}
                            />
                            <input
                              type="text"
                              aria-label={`${stKey} hint EN`}
                              placeholder="Hint (EN)"
                              value={st.actionHint.en}
                              onChange={(e) =>
                                setLabDraft((p) => ({
                                  ...p,
                                  stations: {
                                    ...p.stations,
                                    [stKey]: {
                                      ...st,
                                      actionHint: { ...st.actionHint, en: e.target.value },
                                    },
                                  },
                                }))
                              }
                              className={inputClass}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : contentKey === 'basement' ? (
              <>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="basement-bio-id" className={labelClass}>Personal Bio (ID)</label>
                    <textarea
                      id="basement-bio-id"
                      rows={3}
                      value={basementDraft.bioPersonal.id}
                      onChange={(e) =>
                        setBasementDraft((prev) => ({
                          ...prev,
                          bioPersonal: { ...prev.bioPersonal, id: e.target.value },
                        }))
                      }
                      className={textareaClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="basement-bio-en" className={labelClass}>Personal Bio (EN)</label>
                    <textarea
                      id="basement-bio-en"
                      rows={3}
                      value={basementDraft.bioPersonal.en}
                      onChange={(e) =>
                        setBasementDraft((prev) => ({
                          ...prev,
                          bioPersonal: { ...prev.bioPersonal, en: e.target.value },
                        }))
                      }
                      className={textareaClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="basement-rules-id" className={labelClass}>Rules (ID, 1 per line)</label>
                    <textarea
                      id="basement-rules-id"
                      rows={4}
                      value={rulesTextId}
                      onChange={(e) => setRulesTextId(e.target.value)}
                      className={textareaClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="basement-rules-en" className={labelClass}>Rules (EN, 1 per line)</label>
                    <textarea
                      id="basement-rules-en"
                      rows={4}
                      value={rulesTextEn}
                      onChange={(e) => setRulesTextEn(e.target.value)}
                      className={textareaClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="basement-hobbies-id" className={labelClass}>Hobbies (ID, 1 per line)</label>
                    <textarea
                      id="basement-hobbies-id"
                      rows={4}
                      value={hobbiesTextId}
                      onChange={(e) => setHobbiesTextId(e.target.value)}
                      className={textareaClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="basement-hobbies-en" className={labelClass}>Hobbies (EN, 1 per line)</label>
                    <textarea
                      id="basement-hobbies-en"
                      rows={4}
                      value={hobbiesTextEn}
                      onChange={(e) => setHobbiesTextEn(e.target.value)}
                      className={textareaClass}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="basement-movies" className={labelClass}>Favorite Movies / Series (1 per line)</label>
                    <textarea
                      id="basement-movies"
                      rows={3}
                      value={moviesText}
                      onChange={(e) => setMoviesText(e.target.value)}
                      className={textareaClass}
                    />
                  </div>
                </div>

                {/* Spotify Playlist Embed Configuration */}
                <div className="space-y-4 border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <label htmlFor="basement-spotify-playlist" className={labelClass}>
                        {locale === 'id'
                          ? 'Link Playlist / Album / Lagu Spotify (Embed Utama)'
                          : 'Spotify Playlist / Album / Track URL (Main Embed)'}
                      </label>
                      <p className="mt-1 text-xs text-[var(--text-muted)]">
                        {locale === 'id'
                          ? 'Di Spotify, klik Bagikan -> Salin link, lalu tempel di sini (contoh: https://open.spotify.com/playlist/... atau spotify:playlist:...).'
                          : 'In Spotify, click Share -> Copy link, then paste it here (e.g. https://open.spotify.com/playlist/... or spotify:playlist:...).'}
                      </p>
                    </div>
                  </div>
                  <input
                    id="basement-spotify-playlist"
                    type="text"
                    value={basementDraft.spotifyPlaylistUrl ?? ''}
                    onChange={(e) =>
                      setBasementDraft((prev) => ({
                        ...prev,
                        spotifyPlaylistUrl: e.target.value || null,
                      }))
                    }
                    placeholder="https://open.spotify.com/playlist/..."
                    className={inputClass}
                  />
                  {(() => {
                    const raw = (basementDraft.spotifyPlaylistUrl ?? '').trim();
                    if (!raw) return null;
                    const parsed = parseSpotifyResource(raw);
                    if (!parsed) {
                      return (
                        <p className="text-xs font-medium text-[var(--accent-ink)]">
                          {locale === 'id'
                            ? 'Format link Spotify belum valid. Pastikan domain open.spotify.com atau awalan spotify:.'
                            : 'Invalid Spotify link format. Use an open.spotify.com URL or spotify: URI.'}
                        </p>
                      );
                    }
                    return (
                      <div className="flex flex-wrap items-center gap-3 text-xs">
                        <span className="border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2 py-0.5 font-mono-code uppercase text-[var(--text-primary)]">
                          {locale === 'id' ? `Spotify ${parsed.type} siap` : `Spotify ${parsed.type} ready`}
                        </span>
                        <a
                          href={parsed.canonicalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="underline hover:text-[var(--accent-ink)]"
                        >
                          {locale === 'id' ? 'Buka di Spotify' : 'Open on Spotify'}
                        </a>
                      </div>
                    );
                  })()}

                  <div className="border-t border-[var(--border-subtle)] pt-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className={labelClass}>
                          {locale === 'id'
                            ? 'Daftar Lagu Pilihan (Link Spotify Opsional per Lagu)'
                            : 'Featured Tracks (Optional Per-Track Spotify Links)'}
                        </p>
                        <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                          {locale === 'id'
                            ? 'Jika link lagu diisi, pengunjung bisa klik lagu untuk langsung memutarnya di player Spotify.'
                            : 'When a track link is set, visitors can click it to load and play that track in the Spotify player.'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setBasementDraft((prev) => ({
                            ...prev,
                            playlistTracks: [
                              ...(prev.playlistTracks ?? []),
                              { title: '', artist: '', spotifyUrl: '' },
                            ],
                          }))
                        }
                        className="cursor-pointer border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 font-mono-code text-xs uppercase text-[var(--text-primary)] hover:border-[var(--accent-ink)] hover:text-[var(--accent-ink)]"
                      >
                        {locale === 'id' ? '+ Tambah Lagu' : '+ Add Track'}
                      </button>
                    </div>

                    {(basementDraft.playlistTracks ?? []).length === 0 ? (
                      <p className="mt-3 text-xs text-[var(--text-muted)]">
                        {locale === 'id' ? 'Belum ada lagu tambahan.' : 'No featured tracks added yet.'}
                      </p>
                    ) : (
                      <div className="mt-3 space-y-2.5">
                        {(basementDraft.playlistTracks ?? []).map((track, idx) => {
                          const rawTrackUrl = (track.spotifyUrl ?? '').trim();
                          const parsedTrack = rawTrackUrl ? parseSpotifyResource(rawTrackUrl) : null;
                          return (
                            <div
                              key={idx}
                              className="space-y-2 border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3"
                            >
                              <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_auto]">
                                <input
                                  type="text"
                                  aria-label={`Track ${idx + 1} title`}
                                  placeholder={locale === 'id' ? 'Judul lagu' : 'Track title'}
                                  value={track.title}
                                  onChange={(e) =>
                                    setBasementDraft((prev) => {
                                      const next = [...(prev.playlistTracks ?? [])];
                                      next[idx] = { ...next[idx], title: e.target.value };
                                      return { ...prev, playlistTracks: next };
                                    })
                                  }
                                  className={inputClass}
                                />
                                <input
                                  type="text"
                                  aria-label={`Track ${idx + 1} artist`}
                                  placeholder={locale === 'id' ? 'Artis' : 'Artist'}
                                  value={track.artist}
                                  onChange={(e) =>
                                    setBasementDraft((prev) => {
                                      const next = [...(prev.playlistTracks ?? [])];
                                      next[idx] = { ...next[idx], artist: e.target.value };
                                      return { ...prev, playlistTracks: next };
                                    })
                                  }
                                  className={inputClass}
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    setBasementDraft((prev) => ({
                                      ...prev,
                                      playlistTracks: (prev.playlistTracks ?? []).filter(
                                        (_, i) => i !== idx,
                                      ),
                                    }))
                                  }
                                  className="cursor-pointer border border-[var(--border-strong)] px-3 py-1.5 font-mono-code text-xs uppercase text-[var(--accent-ink)] hover:bg-[var(--bg-primary)]"
                                >
                                  {locale === 'id' ? 'Hapus' : 'Remove'}
                                </button>
                              </div>
                              <div className="flex flex-col gap-1">
                                <input
                                  type="text"
                                  aria-label={`Track ${idx + 1} Spotify URL`}
                                  placeholder="https://open.spotify.com/track/..."
                                  value={track.spotifyUrl ?? ''}
                                  onChange={(e) =>
                                    setBasementDraft((prev) => {
                                      const next = [...(prev.playlistTracks ?? [])];
                                      next[idx] = { ...next[idx], spotifyUrl: e.target.value };
                                      return { ...prev, playlistTracks: next };
                                    })
                                  }
                                  className={inputClass}
                                />
                                {rawTrackUrl && !parsedTrack ? (
                                  <span className="text-[11px] font-medium text-[var(--accent-ink)]">
                                    {locale === 'id'
                                      ? 'Link lagu Spotify tidak valid.'
                                      : 'Invalid Spotify track link.'}
                                  </span>
                                ) : parsedTrack ? (
                                  <span className="font-mono-code text-[11px] text-[var(--text-muted)]">
                                    {locale === 'id'
                                      ? `Terhubung: Spotify ${parsedTrack.type}`
                                      : `Linked: Spotify ${parsedTrack.type}`}
                                  </span>
                                ) : null}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <label htmlFor="basement-hologram-url" className={labelClass}>
                      Core Hologram Cutout URL (alpha WebP)
                    </label>
                    <input
                      id="basement-hologram-url"
                      type="text"
                      value={basementDraft.hologramCutoutUrl}
                      onChange={(e) =>
                        setBasementDraft((prev) => ({
                          ...prev,
                          hologramCutoutUrl: e.target.value,
                        }))
                      }
                      className={inputClass}
                    />
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      disabled={assetUploading}
                      aria-label="Upload hologram alpha image"
                      onChange={(e) => handleContentUpload(e, 'alpha', 'hologram')}
                      className="text-xs file:mr-2 file:cursor-pointer file:border file:border-[var(--border-strong)] file:bg-[var(--bg-surface)] file:px-2.5 file:py-1 file:text-xs file:uppercase"
                    />
                  </div>
                  <div className="space-y-2">
                    <label htmlFor="basement-subliminal-url" className={labelClass}>
                      Subliminal Frame Override URL (asset WebP)
                    </label>
                    <input
                      id="basement-subliminal-url"
                      type="text"
                      value={basementDraft.subliminalImageUrl ?? ''}
                      onChange={(e) =>
                        setBasementDraft((prev) => ({
                          ...prev,
                          subliminalImageUrl: e.target.value || null,
                        }))
                      }
                      placeholder="Leave empty for procedural glitch frame"
                      className={inputClass}
                    />
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      disabled={assetUploading}
                      aria-label="Upload subliminal asset image"
                      onChange={(e) => handleContentUpload(e, 'asset', 'subliminal')}
                      className="text-xs file:mr-2 file:cursor-pointer file:border file:border-[var(--border-strong)] file:bg-[var(--bg-surface)] file:px-2.5 file:py-1 file:text-xs file:uppercase"
                    />
                  </div>
                </div>
              </>
            ) : contentKey === 'profile' && profileDraft ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>Full Name</label>
                  <input type="text" value={profileDraft.fullName} onChange={(e) => setProfileDraft((p) => (p ? { ...p, fullName: e.target.value } : p))} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>School</label>
                  <input type="text" value={profileDraft.school} onChange={(e) => setProfileDraft((p) => (p ? { ...p, school: e.target.value } : p))} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Role (ID)</label>
                  <input type="text" value={profileDraft.role.id} onChange={(e) => setProfileDraft((p) => (p ? { ...p, role: { ...p.role, id: e.target.value } } : p))} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Role (EN)</label>
                  <input type="text" value={profileDraft.role.en} onChange={(e) => setProfileDraft((p) => (p ? { ...p, role: { ...p.role, en: e.target.value } } : p))} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Tagline (ID)</label>
                  <textarea rows={2} value={profileDraft.tagline.id} onChange={(e) => setProfileDraft((p) => (p ? { ...p, tagline: { ...p.tagline, id: e.target.value } } : p))} className={textareaClass} />
                </div>
                <div>
                  <label className={labelClass}>Tagline (EN)</label>
                  <textarea rows={2} value={profileDraft.tagline.en} onChange={(e) => setProfileDraft((p) => (p ? { ...p, tagline: { ...p.tagline, en: e.target.value } } : p))} className={textareaClass} />
                </div>
                <div>
                  <label className={labelClass}>Location (ID)</label>
                  <input type="text" value={profileDraft.location.id} onChange={(e) => setProfileDraft((p) => (p ? { ...p, location: { ...p.location, id: e.target.value } } : p))} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Location (EN)</label>
                  <input type="text" value={profileDraft.location.en} onChange={(e) => setProfileDraft((p) => (p ? { ...p, location: { ...p.location, en: e.target.value } } : p))} className={inputClass} />
                </div>
                <div className="space-y-1.5">
                  <label className={labelClass}>Front Photo 1 URL (Student / Baju Putih)</label>
                  <input type="text" value={profileDraft.photoFrontDefaultUrl ?? ''} onChange={(e) => setProfileDraft((p) => (p ? { ...p, photoFrontDefaultUrl: e.target.value } : p))} className={inputClass} />
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    disabled={assetUploading}
                    aria-label="Upload front lanyard photo 1"
                    onChange={(e) =>
                      handleContentUpload(e, 'alpha', undefined, (url) =>
                        setProfileDraft((p) => (p ? { ...p, photoFrontDefaultUrl: url } : p)),
                      )
                    }
                    className="text-xs file:mr-2 file:cursor-pointer file:border file:border-[var(--border-strong)] file:bg-[var(--bg-primary)] file:px-2.5 file:py-1 file:text-xs file:uppercase"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className={labelClass}>Front Photo 2 URL (Wakil MPK)</label>
                  <input type="text" value={profileDraft.photoFrontMaskUrl ?? ''} onChange={(e) => setProfileDraft((p) => (p ? { ...p, photoFrontMaskUrl: e.target.value } : p))} className={inputClass} />
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    disabled={assetUploading}
                    aria-label="Upload front lanyard photo 2"
                    onChange={(e) =>
                      handleContentUpload(e, 'alpha', undefined, (url) =>
                        setProfileDraft((p) => (p ? { ...p, photoFrontMaskUrl: url } : p)),
                      )
                    }
                    className="text-xs file:mr-2 file:cursor-pointer file:border file:border-[var(--border-strong)] file:bg-[var(--bg-primary)] file:px-2.5 file:py-1 file:text-xs file:uppercase"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className={labelClass}>Back Photo 1 URL (Developer / Baju Hijau)</label>
                  <input type="text" value={profileDraft.photoBackDefaultUrl ?? ''} onChange={(e) => setProfileDraft((p) => (p ? { ...p, photoBackDefaultUrl: e.target.value } : p))} className={inputClass} />
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    disabled={assetUploading}
                    aria-label="Upload back lanyard photo 1"
                    onChange={(e) =>
                      handleContentUpload(e, 'alpha', undefined, (url) =>
                        setProfileDraft((p) => (p ? { ...p, photoBackDefaultUrl: url } : p)),
                      )
                    }
                    className="text-xs file:mr-2 file:cursor-pointer file:border file:border-[var(--border-strong)] file:bg-[var(--bg-primary)] file:px-2.5 file:py-1 file:text-xs file:uppercase"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className={labelClass}>Back Photo 2 URL (Engineer / Baju Merah)</label>
                  <input type="text" value={profileDraft.photoBackMaskUrl ?? ''} onChange={(e) => setProfileDraft((p) => (p ? { ...p, photoBackMaskUrl: e.target.value } : p))} className={inputClass} />
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    disabled={assetUploading}
                    aria-label="Upload back lanyard photo 2"
                    onChange={(e) =>
                      handleContentUpload(e, 'alpha', undefined, (url) =>
                        setProfileDraft((p) => (p ? { ...p, photoBackMaskUrl: url } : p)),
                      )
                    }
                    className="text-xs file:mr-2 file:cursor-pointer file:border file:border-[var(--border-strong)] file:bg-[var(--bg-primary)] file:px-2.5 file:py-1 file:text-xs file:uppercase"
                  />
                </div>
                <div>
                  <label className={labelClass}>Email</label>
                  <input type="email" value={profileDraft.contacts.email} onChange={(e) => setProfileDraft((p) => (p ? { ...p, contacts: { ...p.contacts, email: e.target.value } } : p))} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>GitHub URL</label>
                  <input type="text" value={profileDraft.contacts.githubUrl} onChange={(e) => setProfileDraft((p) => (p ? { ...p, contacts: { ...p.contacts, githubUrl: e.target.value } } : p))} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>LinkedIn URL</label>
                  <input type="text" value={profileDraft.contacts.linkedinUrl} onChange={(e) => setProfileDraft((p) => (p ? { ...p, contacts: { ...p.contacts, linkedinUrl: e.target.value } } : p))} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>Instagram URL</label>
                  <input type="text" value={profileDraft.contacts.instagramUrl} onChange={(e) => setProfileDraft((p) => (p ? { ...p, contacts: { ...p.contacts, instagramUrl: e.target.value } } : p))} className={inputClass} />
                </div>
              </div>
            ) : contentKey === 'services' ? (
              <div className="space-y-4">
                {servicesDraft.map((srv, idx) => (
                  <div key={`${srv.code}-${idx}`} className="space-y-3 border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-code text-xs font-bold text-[var(--accent-ink)]">#{srv.code || idx + 1}</span>
                      <button
                        type="button"
                        onClick={() => setServicesDraft((prev) => prev.filter((_, i) => i !== idx))}
                        className="cursor-pointer text-xs uppercase text-[var(--accent-ink)] underline"
                      >
                        Remove
                      </button>
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <input type="text" placeholder="Code (01)" value={srv.code} onChange={(e) => setServicesDraft((prev) => prev.map((it, i) => (i === idx ? { ...it, code: e.target.value } : it)))} className={inputClass} />
                      <input type="text" placeholder="Title (ID)" value={srv.title.id} onChange={(e) => setServicesDraft((prev) => prev.map((it, i) => (i === idx ? { ...it, title: { ...it.title, id: e.target.value } } : it)))} className={inputClass} />
                      <input type="text" placeholder="Title (EN)" value={srv.title.en} onChange={(e) => setServicesDraft((prev) => prev.map((it, i) => (i === idx ? { ...it, title: { ...it.title, en: e.target.value } } : it)))} className={inputClass} />
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <textarea rows={2} placeholder="Summary (ID)" value={srv.summary.id} onChange={(e) => setServicesDraft((prev) => prev.map((it, i) => (i === idx ? { ...it, summary: { ...it.summary, id: e.target.value } } : it)))} className={textareaClass} />
                      <textarea rows={2} placeholder="Summary (EN)" value={srv.summary.en} onChange={(e) => setServicesDraft((prev) => prev.map((it, i) => (i === idx ? { ...it, summary: { ...it.summary, en: e.target.value } } : it)))} className={textareaClass} />
                    </div>
                    <input type="text" placeholder="Tags (comma separated)" value={srv.tags.join(', ')} onChange={(e) => setServicesDraft((prev) => prev.map((it, i) => (i === idx ? { ...it, tags: e.target.value.split(',').map((t) => t.trim()).filter(Boolean) } : it)))} className={inputClass} />
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    setServicesDraft((prev) => [
                      ...prev,
                      {
                        code: String(prev.length + 1).padStart(2, '0'),
                        title: { id: '', en: '' },
                        summary: { id: '', en: '' },
                        tags: [],
                      },
                    ])
                  }
                  className="cursor-pointer border border-[var(--border-strong)] bg-[var(--bg-primary)] px-4 py-2 text-xs font-bold uppercase text-[var(--text-primary)] hover:border-[var(--accent)]"
                >
                  + Add Service
                </button>
              </div>
            ) : contentKey === 'books' ? (
              <div className="space-y-4">
                {booksDraft.map((book, idx) => (
                  <div key={`${book.title}-${idx}`} className="space-y-3 border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-code text-xs font-bold text-[var(--accent-ink)]">Book {idx + 1}</span>
                      <button
                        type="button"
                        onClick={() => setBooksDraft((prev) => prev.filter((_, i) => i !== idx))}
                        className="cursor-pointer text-xs uppercase text-[var(--accent-ink)] underline"
                      >
                        Remove
                      </button>
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                      <input type="text" placeholder="Title" value={book.title} onChange={(e) => setBooksDraft((prev) => prev.map((it, i) => (i === idx ? { ...it, title: e.target.value } : it)))} className={`${inputClass} sm:col-span-2`} />
                      <input type="text" placeholder="Year" value={book.year} onChange={(e) => setBooksDraft((prev) => prev.map((it, i) => (i === idx ? { ...it, year: e.target.value } : it)))} className={inputClass} />
                      <input type="text" placeholder="Program" value={book.program} onChange={(e) => setBooksDraft((prev) => prev.map((it, i) => (i === idx ? { ...it, program: e.target.value } : it)))} className={inputClass} />
                    </div>
                    <div className="space-y-1.5">
                      <input type="text" placeholder="Cover URL (optional)" value={book.coverUrl ?? ''} onChange={(e) => setBooksDraft((prev) => prev.map((it, i) => (i === idx ? { ...it, coverUrl: e.target.value || undefined } : it)))} className={inputClass} />
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        disabled={assetUploading}
                        aria-label={`Upload cover for book ${idx + 1}`}
                        onChange={(e) =>
                          handleContentUpload(e, 'asset', undefined, (url) =>
                            setBooksDraft((prev) =>
                              prev.map((it, i) => (i === idx ? { ...it, coverUrl: url } : it)),
                            ),
                          )
                        }
                        className="text-xs file:mr-2 file:cursor-pointer file:border file:border-[var(--border-strong)] file:bg-[var(--bg-surface)] file:px-2.5 file:py-1 file:text-xs file:uppercase"
                      />
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <textarea rows={2} placeholder="Synopsis (ID)" value={book.synopsis.id} onChange={(e) => setBooksDraft((prev) => prev.map((it, i) => (i === idx ? { ...it, synopsis: { ...it.synopsis, id: e.target.value } } : it)))} className={textareaClass} />
                      <textarea rows={2} placeholder="Synopsis (EN)" value={book.synopsis.en} onChange={(e) => setBooksDraft((prev) => prev.map((it, i) => (i === idx ? { ...it, synopsis: { ...it.synopsis, en: e.target.value } } : it)))} className={textareaClass} />
                    </div>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    setBooksDraft((prev) => [
                      ...prev,
                      { title: '', year: String(new Date().getFullYear()), program: 'SABUKU', synopsis: { id: '', en: '' } },
                    ])
                  }
                  className="cursor-pointer border border-[var(--border-strong)] bg-[var(--bg-primary)] px-4 py-2 text-xs font-bold uppercase text-[var(--text-primary)] hover:border-[var(--accent)]"
                >
                  + Add Book
                </button>
              </div>
            ) : contentKey === 'records' ? (
              <div className="space-y-4">
                {recordsDraft.map((rec, idx) => (
                  <div key={`${rec.year}-${idx}`} className="space-y-3 border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-code text-xs font-bold text-[var(--accent-ink)]">Record {idx + 1}</span>
                      <button
                        type="button"
                        onClick={() => setRecordsDraft((prev) => prev.filter((_, i) => i !== idx))}
                        className="cursor-pointer text-xs uppercase text-[var(--accent-ink)] underline"
                      >
                        Remove
                      </button>
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <input type="text" placeholder="Year" value={rec.year} onChange={(e) => setRecordsDraft((prev) => prev.map((it, i) => (i === idx ? { ...it, year: e.target.value } : it)))} className={inputClass} />
                      <select value={rec.category} onChange={(e) => setRecordsDraft((prev) => prev.map((it, i) => (i === idx ? { ...it, category: e.target.value as TrackRecordItem['category'] } : it)))} className={inputClass}>
                        <option value="leadership">leadership</option>
                        <option value="debate">debate</option>
                        <option value="academic">academic</option>
                        <option value="speaking">speaking</option>
                      </select>
                      <input type="text" placeholder="Doc Link URL (optional)" value={rec.docLinkUrl ?? ''} onChange={(e) => setRecordsDraft((prev) => prev.map((it, i) => (i === idx ? { ...it, docLinkUrl: e.target.value || undefined } : it)))} className={inputClass} />
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <input type="text" placeholder="Title (ID)" value={rec.title.id} onChange={(e) => setRecordsDraft((prev) => prev.map((it, i) => (i === idx ? { ...it, title: { ...it.title, id: e.target.value } } : it)))} className={inputClass} />
                      <input type="text" placeholder="Title (EN)" value={rec.title.en} onChange={(e) => setRecordsDraft((prev) => prev.map((it, i) => (i === idx ? { ...it, title: { ...it.title, en: e.target.value } } : it)))} className={inputClass} />
                      <input type="text" placeholder="Organization (ID)" value={rec.organization.id} onChange={(e) => setRecordsDraft((prev) => prev.map((it, i) => (i === idx ? { ...it, organization: { ...it.organization, id: e.target.value } } : it)))} className={inputClass} />
                      <input type="text" placeholder="Organization (EN)" value={rec.organization.en} onChange={(e) => setRecordsDraft((prev) => prev.map((it, i) => (i === idx ? { ...it, organization: { ...it.organization, en: e.target.value } } : it)))} className={inputClass} />
                    </div>
                    <div className="space-y-1.5">
                      <input type="text" placeholder="Doc Image URL (optional)" value={rec.docImageUrl ?? ''} onChange={(e) => setRecordsDraft((prev) => prev.map((it, i) => (i === idx ? { ...it, docImageUrl: e.target.value || undefined } : it)))} className={inputClass} />
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        disabled={assetUploading}
                        aria-label={`Upload image for record ${idx + 1}`}
                        onChange={(e) =>
                          handleContentUpload(e, 'asset', undefined, (url) =>
                            setRecordsDraft((prev) =>
                              prev.map((it, i) => (i === idx ? { ...it, docImageUrl: url } : it)),
                            ),
                          )
                        }
                        className="text-xs file:mr-2 file:cursor-pointer file:border file:border-[var(--border-strong)] file:bg-[var(--bg-surface)] file:px-2.5 file:py-1 file:text-xs file:uppercase"
                      />
                    </div>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    setRecordsDraft((prev) => [
                      ...prev,
                      {
                        year: String(new Date().getFullYear()),
                        category: 'leadership',
                        title: { id: '', en: '' },
                        organization: { id: '', en: '' },
                      },
                    ])
                  }
                  className="cursor-pointer border border-[var(--border-strong)] bg-[var(--bg-primary)] px-4 py-2 text-xs font-bold uppercase text-[var(--text-primary)] hover:border-[var(--accent)]"
                >
                  + Add Record
                </button>
              </div>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
              <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
                <label htmlFor="asset-uploader" className="cursor-pointer underline">
                  Upload WebP asset
                </label>
                <input
                  id="asset-uploader"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  disabled={assetUploading}
                  onChange={(e) => handleContentUpload(e, 'asset', 'generic')}
                  className="sr-only"
                />
                {lastAssetUrl && <span className="font-mono-code break-all">{lastAssetUrl}</span>}
              </div>
              <button
                type="button"
                onClick={handleSaveContent}
                className="inline-flex min-h-[44px] cursor-pointer items-center border border-[var(--accent-fill)] bg-[var(--accent-fill)] px-6 text-xs font-bold tracking-wider uppercase text-[var(--accent-contrast)]"
              >
                Save {contentKey}
              </button>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'guestbook' && (
        <div className="space-y-3">
          {guestbookEntries.length === 0 ? (
            <p className="border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 text-sm text-[var(--text-muted)]">
              {locale === 'id' ? 'Belum ada pesan buku tamu.' : 'No guestbook entries yet.'}
            </p>
          ) : (
            <ul className="divide-y divide-[var(--border-subtle)] border border-[var(--border-strong)] bg-[var(--bg-surface)]">
              {guestbookEntries.map((entry) => (
                <li key={entry.id} className="flex items-start justify-between gap-4 p-4">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[var(--text-primary)]">{entry.name}</p>
                    <p className="mt-1 text-sm whitespace-pre-wrap text-[var(--text-primary)]">
                      {entry.message}
                    </p>
                    <p className="font-mono-code mt-1.5 text-[11px] tabular-nums text-[var(--text-muted)]">
                      {formatDate(entry.createdAt)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteGuestbook(entry.id)}
                    className="min-h-[36px] shrink-0 cursor-pointer border border-[var(--border-subtle)] px-3 text-xs font-semibold uppercase text-[var(--accent)] hover:border-[var(--accent)]"
                  >
                    Delete
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {activeTab === 'inquiries' && (
        <div className="space-y-3">
          {inquiries.length === 0 ? (
            <p className="border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 text-sm text-[var(--text-muted)]">
              {locale === 'id' ? 'Belum ada brief proyek masuk.' : 'No project inquiries yet.'}
            </p>
          ) : (
            <ul className="divide-y divide-[var(--border-subtle)] border border-[var(--border-strong)] bg-[var(--bg-surface)]">
              {inquiries.map((inq) => (
                <li key={inq.id} className="flex items-start justify-between gap-4 p-4">
                  <div className="min-w-0 space-y-1">
                    <p className="text-sm font-semibold text-[var(--text-primary)]">
                      {inq.clientName} ·{' '}
                      <span className="font-mono-code text-xs font-normal text-[var(--text-muted)]">
                        {inq.clientEmail}
                      </span>
                    </p>
                    <p className="font-mono-code text-[11px] uppercase text-[var(--text-muted)]">
                      {inq.serviceType}
                      {inq.companyOrOrg ? ` · ${inq.companyOrOrg}` : ''}
                      {inq.timelineTarget ? ` · ${inq.timelineTarget}` : ''}
                    </p>
                    <p className="pt-1 text-sm whitespace-pre-wrap text-[var(--text-primary)]">
                      {inq.projectSummary}
                    </p>
                    <p className="font-mono-code pt-1 text-[11px] tabular-nums text-[var(--text-muted)]">
                      {formatDate(inq.createdAt)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteInquiry(inq.id)}
                    className="min-h-[36px] shrink-0 cursor-pointer border border-[var(--border-subtle)] px-3 text-xs font-semibold uppercase text-[var(--accent)] hover:border-[var(--accent)]"
                  >
                    Delete
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
