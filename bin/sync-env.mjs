#!/usr/bin/env node
// bin/sync-env — diff your local .env against .env.example and report any
// missing keys. Run before debugging "why doesn't my feature work" — it's
// usually a missing env var.

import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const ROOT = process.cwd()

function parse(filepath) {
  if (!existsSync(filepath)) return null
  const out = new Map()
  for (const line of readFileSync(filepath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const eq = trimmed.indexOf('=')
    if (eq < 0) continue
    const key = trimmed.slice(0, eq).trim()
    const value = trimmed.slice(eq + 1)
    out.set(key, value)
  }
  return out
}

const examplePath = resolve(ROOT, '.env.example')
const envPath = resolve(ROOT, '.env')

const example = parse(examplePath)
if (!example) {
  console.error('No .env.example found. Nothing to diff against.')
  process.exit(1)
}

const env = parse(envPath)
if (!env) {
  console.error('No .env file found. Copy .env.example to .env first:')
  console.error('  cp .env.example .env')
  process.exit(1)
}

const missing = []
const extra = []
for (const key of example.keys()) if (!env.has(key)) missing.push(key)
for (const key of env.keys()) if (!example.has(key)) extra.push(key)

if (missing.length === 0 && extra.length === 0) {
  console.log('✓ .env and .env.example are in sync.')
  process.exit(0)
}

if (missing.length > 0) {
  console.log('⚠ Missing in your .env (defined in .env.example):')
  for (const k of missing) console.log(`  - ${k}`)
}
if (extra.length > 0) {
  console.log('ℹ Present in your .env but NOT in .env.example (possibly orphaned):')
  for (const k of extra) console.log(`  + ${k}`)
}
process.exit(missing.length > 0 ? 1 : 0)
