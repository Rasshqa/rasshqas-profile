import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const CANDIDATE_DIRS = [
  path.join(ROOT, '.vercel/output/static/_astro'),
  path.join(ROOT, 'dist/client/_astro'),
];

const NON_LAB_ENTRY_PREFIXES = [
  'BaseLayout.',
  'SiteHeader.',
  'HeroScene.',
  'ServicesScene.',
  'WorksAndGithubScene.',
  'StackScene.',
  'DossierScene.',
  'ContactScene.',
  'PrintableCv.',
  'LabGateways.',
  'pro-sync.',
  'SocialIcons.',
];

const FORBIDDEN_MARKERS = [
  'LabExperience',
  'useLabStore',
  'labAudioEngine',
  'LabAudioEngine',
  'SpiralCarousel',
  'ReactorCore',
  'PeriodicBoard',
  'SuperlabFloor',
  'BasementFloor',
  'ElevatorTransitionOverlay',
  'zustand',
  'superlab-floor-root',
  'basement-floor-root',
  'elevator-transition',
];

const IMPORT_RE = /(?:import|export)\s*(?:[^'"]*from\s*)?['"]([^'"]+\.js)['"]/g;
const DYNAMIC_IMPORT_RE = /import\(\s*['"]([^'"]+\.js)['"]\s*\)/g;

function extractRelativeImports(code) {
  const deps = new Set();
  for (const re of [IMPORT_RE, DYNAMIC_IMPORT_RE]) {
    re.lastIndex = 0;
    let match;
    while ((match = re.exec(code)) !== null) {
      deps.add(path.basename(match[1]));
    }
  }
  return [...deps];
}

function inspectDir(astroDir) {
  if (!existsSync(astroDir) || !statSync(astroDir).isDirectory()) {
    return { exists: false, errors: [] };
  }

  const jsFiles = readdirSync(astroDir).filter((f) => f.endsWith('.js'));
  if (jsFiles.length === 0) {
    return {
      exists: false,
      errors: [`No built .js chunks found in ${path.relative(ROOT, astroDir)}`],
    };
  }

  const chunkContents = new Map();
  for (const file of jsFiles) {
    chunkContents.set(file, readFileSync(path.join(astroDir, file), 'utf8'));
  }

  const entries = jsFiles.filter((file) =>
    NON_LAB_ENTRY_PREFIXES.some((prefix) => file.startsWith(prefix)),
  );

  if (entries.length === 0) {
    return {
      exists: true,
      errors: [`No Pro Page / CV entry chunks found in ${path.relative(ROOT, astroDir)}`],
    };
  }

  const labChunks = jsFiles.filter((file) => file.startsWith('LabExperience.'));
  if (labChunks.length === 0) {
    return {
      exists: true,
      errors: [`Expected isolated LabExperience chunk in ${path.relative(ROOT, astroDir)}, found none`],
    };
  }

  const errors = [];
  const visited = new Set();

  function walk(file, chain) {
    const key = `${chain[0]}::${file}`;
    if (visited.has(key)) return;
    visited.add(key);

    if (file.startsWith('LabExperience.')) {
      errors.push(
        `Non-lab entry leaks into isolated /lab chunk: ${[...chain, file].join(' -> ')}`,
      );
      return;
    }

    const code = chunkContents.get(file);
    if (!code) return;

    // Only scan non-vendor chunks or direct entries for zustand/lab markers
    // (react-three-fiber.esm.js is legitimately shared with HeroScene/StackScene).
    const isSharedR3fVendor = file.startsWith('react-three-fiber.');
    if (!isSharedR3fVendor) {
      for (const marker of FORBIDDEN_MARKERS) {
        if (code.includes(marker)) {
          errors.push(
            `Forbidden /lab marker "${marker}" found in chunk "${file}" (reachable from ${chain.join(' -> ')})`,
          );
        }
      }
    }

    for (const dep of extractRelativeImports(code)) {
      if (chunkContents.has(dep)) {
        walk(dep, [...chain, file]);
      }
    }
  }

  for (const entry of entries) {
    walk(entry, [entry]);
  }

  return {
    exists: true,
    checkedDir: path.relative(ROOT, astroDir),
    entryCount: entries.length,
    labChunks,
    errors,
  };
}

let checkedAny = false;
const allErrors = [];

for (const dir of CANDIDATE_DIRS) {
  const result = inspectDir(dir);
  if (!result.exists) {
    if (result.errors.length > 0) allErrors.push(...result.errors);
    continue;
  }
  checkedAny = true;
  if (result.errors.length > 0) {
    allErrors.push(...result.errors);
  } else {
    console.log(
      `[isolation] PASS ${result.checkedDir}: ${result.entryCount} Pro/CV chunks verified clean; isolated /lab chunk(s): ${result.labChunks.join(', ')}`,
    );
  }
}

if (!checkedAny) {
  console.error('[isolation] FAIL: No built Astro client chunk directory found.');
  process.exit(1);
}

if (allErrors.length > 0) {
  console.error('[isolation] FAIL:');
  for (const err of allErrors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}
