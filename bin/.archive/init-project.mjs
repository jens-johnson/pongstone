#!/usr/bin/env node
// bin/init-project — one-time personalization for a freshly-cloned template.
//
// Walks the project, swaps placeholder tokens, regenerates the ASCII header,
// initializes git, installs deps, and optionally applies GitHub repo settings.
//
// Idempotency: refuses to run if package.json's name field is not the
// placeholder. Use --force to override (e.g. re-personalize after editing).

import { execSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { readdir } from 'node:fs/promises'
import { join, relative } from 'node:path'
import { stdin as input, stdout as output } from 'node:process'
import { createInterface } from 'node:readline/promises'

import figlet from 'figlet'

const ROOT = process.cwd()
const SELF = relative(ROOT, new URL(import.meta.url).pathname)

// --- Constants --------------------------------------------------------------

const ALLOWED_FONTS = ['ANSI Shadow', 'Big', 'Slant', 'Doom', '3D-ASCII', 'Cyberlarge', 'Standard']

const SKIP_DIRS = new Set([
  '.git',
  'node_modules',
  '.nuxt',
  '.output',
  '.cache',
  'dist',
  'coverage',
  'playwright-report',
  'test-results',
])

// Binary-ish extensions we won't try to read as text.
const SKIP_EXT = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.gif',
  '.webp',
  '.ico',
  '.woff',
  '.woff2',
  '.ttf',
  '.eot',
  '.pdf',
  '.zip',
  '.gz',
  '.tgz',
  '.lock',
])

// --- Helpers ----------------------------------------------------------------

function log(label, msg) {
  const colors = { info: '\x1b[36m', ok: '\x1b[32m', warn: '\x1b[33m', err: '\x1b[31m' }
  const reset = '\x1b[0m'
  console.log(
    `${colors[label] ?? ''}${label === 'ok' ? '✓' : label === 'err' ? '✗' : '→'}${reset} ${msg}`,
  )
}

async function* walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name)) continue
    const full = join(dir, entry.name)
    if (entry.isDirectory()) yield* walk(full)
    else if (entry.isFile()) yield full
  }
}

async function prompt(rl, question, defaultValue) {
  const hint = defaultValue ? ` (${defaultValue})` : ''
  const answer = (await rl.question(`  ${question}${hint}: `)).trim()
  return answer || defaultValue
}

function ghOwnerRepo() {
  try {
    const remote = execSync('git remote get-url origin', { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim()
    const m = remote.match(/[:/]([^/]+)\/([^/]+?)(\.git)?$/)
    if (m) return { owner: m[1], repo: m[2] }
  } catch {
    /* no remote yet */
  }
  return null
}

function detectAuthor() {
  try {
    return execSync('git config user.name', { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim()
  } catch {
    return null
  }
}

// --- Main -------------------------------------------------------------------

async function main() {
  const args = new Set(process.argv.slice(2))
  const force = args.has('--force')

  // Idempotency guard
  const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'))
  if (!pkg.name.includes('Pongstone') && !force) {
    log('warn', 'Project appears to be already initialized.')
    log('warn', 'Re-run with --force to personalize again.')
    process.exit(1)
  }

  // --- Banner ---
  console.log()
  console.log(figlet.textSync('init project', { font: 'Standard' }))
  console.log()
  log('info', 'Personalizing this template. Press Ctrl+C any time to abort.\n')

  const rl = createInterface({ input, output })

  try {
    // --- Gather answers ---
    const detected = ghOwnerRepo()
    const detectedAuthor = detectAuthor()

    const projectName = await prompt(
      rl,
      'Project name (display name, e.g. "Acme App")',
      detected?.repo,
    )
    if (!projectName) throw new Error('Project name is required.')

    const packageName = await prompt(
      rl,
      'npm package name (kebab-case)',
      projectName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, ''),
    )

    const description = await prompt(rl, 'One-line description', 'A Nuxt 4 SSR app.')
    const author = await prompt(rl, 'Author', detectedAuthor ?? '')
    const repoSlug = await prompt(
      rl,
      'GitHub repo slug (owner/repo)',
      detected ? `${detected.owner}/${detected.repo}` : '',
    )
    const githubUsername = repoSlug ? repoSlug.split('/')[0] : ''
    const templateSlug = await prompt(
      rl,
      'Template source repo slug (for credit in README)',
      'cjohnson/fullstack-nuxt-ssr-ts-template',
    )

    console.log()
    log('info', 'Pick an ASCII header font (used in the dev banner):')
    for (const font of ALLOWED_FONTS) {
      console.log(`\n── ${font} ──`)
      console.log(figlet.textSync(projectName.slice(0, 10) || 'PROJECT', { font }))
    }
    const font = await prompt(rl, `Font name`, 'ANSI Shadow')
    if (!ALLOWED_FONTS.includes(font)) {
      throw new Error(`Font must be one of: ${ALLOWED_FONTS.join(', ')}`)
    }

    const replacements = {
      PROJECT_NAME: projectName,
      PROJECT_DESCRIPTION: description,
      PROJECT_AUTHOR: author,
      REPO_SLUG: repoSlug,
      TEMPLATE_REPO_SLUG: templateSlug,
      GITHUB_USERNAME: githubUsername,
      FAVICON_LETTER: (projectName.match(/[A-Za-z]/)?.[0] ?? 'A').toUpperCase(),
      YEAR: String(new Date().getFullYear()),
    }

    // --- Swap placeholders across every text file ---
    console.log()
    log('info', 'Substituting placeholder tokens…')
    let touchedFiles = 0
    let touchedReplacements = 0
    for await (const file of walk(ROOT)) {
      const ext = file.slice(file.lastIndexOf('.'))
      if (SKIP_EXT.has(ext)) continue
      if (file.endsWith(SELF)) continue // don't rewrite ourselves
      let contents
      try {
        contents = readFileSync(file, 'utf8')
      } catch {
        continue
      }
      let changed = false
      for (const [token, value] of Object.entries(replacements)) {
        // Placeholder format is [[TOKEN]] because:
        //   - {{TOKEN}} collides with vue-i18n interpolation in locale files
        //   - __TOKEN__ collides with Markdown bold (Prettier normalizes it)
        //   - [[TOKEN]] survives both parsers and is visually distinct.
        const placeholder = `[[${token}]]`
        if (contents.includes(placeholder)) {
          contents = contents.split(placeholder).join(value)
          changed = true
          touchedReplacements++
        }
      }
      if (changed) {
        writeFileSync(file, contents)
        touchedFiles++
      }
    }

    // Special: package.json name must match the slug (npm rules), not the display name.
    const pkgPath = join(ROOT, 'package.json')
    const pkgJson = JSON.parse(readFileSync(pkgPath, 'utf8'))
    pkgJson.name = packageName
    writeFileSync(pkgPath, JSON.stringify(pkgJson, null, 2) + '\n')

    log('ok', `${touchedReplacements} replacements across ${touchedFiles} files.`)

    // --- Regenerate ASCII header ---
    log('info', 'Generating ASCII header…')
    const banner = figlet.textSync(projectName, { font })
    mkdirSync(join(ROOT, '.claude'), { recursive: true })
    writeFileSync(join(ROOT, '.claude', 'ascii-header.txt'), banner + '\n')
    log('ok', 'ASCII header cached at .claude/ascii-header.txt')

    // --- .env from .env.example ---
    if (!existsSync(join(ROOT, '.env'))) {
      writeFileSync(join(ROOT, '.env'), readFileSync(join(ROOT, '.env.example'), 'utf8'))
      log('ok', '.env created from .env.example')
    }

    // --- Confirm before destructive steps ---
    console.log()
    const shouldInstall = (await prompt(rl, 'Run `pnpm install` now?', 'Y'))
      .toLowerCase()
      .startsWith('y')
    const shouldGitInit = !existsSync(join(ROOT, '.git'))
      ? (await prompt(rl, 'Initialize git repo?', 'Y')).toLowerCase().startsWith('y')
      : false
    const shouldConfigGh = repoSlug
      ? (await prompt(rl, 'Apply standard GitHub repo settings (branch protection, etc.)?', 'N'))
          .toLowerCase()
          .startsWith('y')
      : false

    rl.close()

    if (shouldGitInit) {
      log('info', 'Initializing git…')
      execSync('git init -b main', { stdio: 'inherit' })
      execSync('git add -A', { stdio: 'inherit' })
      execSync('git commit -m "chore: initial commit from fullstack-nuxt-ssr-ts-template"', {
        stdio: 'inherit',
      })
      if (repoSlug) {
        execSync(`git remote add origin git@github.com:${repoSlug}.git`, { stdio: 'inherit' })
      }
    }

    if (shouldInstall) {
      log('info', 'Running pnpm install (this may take a minute)…')
      execSync('pnpm install', { stdio: 'inherit' })
    }

    if (shouldConfigGh) {
      log('info', 'Applying GitHub repo settings…')
      execSync('bash bin/configure-github-repo.sh', { stdio: 'inherit' })
    }

    // --- Self-archive ---
    log('info', 'Archiving init-project script…')
    const archiveDir = join(ROOT, 'bin', '.archive')
    mkdirSync(archiveDir, { recursive: true })
    renameSync(join(ROOT, 'bin', 'init-project.mjs'), join(archiveDir, 'init-project.mjs'))

    // --- Done ---
    console.log()
    console.log(banner)
    console.log()
    log('ok', `${projectName} is ready. Next:`)
    console.log()
    console.log('  pnpm dev                     # start the dev server')
    console.log('  pnpm check                   # run every gate locally')
    console.log('  open CLAUDE.md               # read the conventions')
    if (!shouldConfigGh && repoSlug) {
      console.log('  bash bin/configure-github-repo.sh    # apply repo settings later')
    }
    console.log()
  } finally {
    if (!rl.closed) rl.close()
  }
}

main().catch((err) => {
  log('err', err.message)
  process.exit(1)
})
