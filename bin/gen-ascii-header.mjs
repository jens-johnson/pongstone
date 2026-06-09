#!/usr/bin/env node
// bin/gen-ascii-header — generates an ASCII-art banner for the project.
//
// Usage:
//   pnpm ascii-header --text "Project Name"
//   pnpm ascii-header --text "Project" --font "Slant"
//   pnpm ascii-header --list                 # preview every allowed font
//
// Output is written to stdout AND cached at .claude/ascii-header.txt so the
// dev banner doesn't regenerate every run.

import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

import figlet from 'figlet'

// Curated allow-list. Keeps output predictable across machines and avoids
// shipping every figlet font.
const ALLOWED_FONTS = ['ANSI Shadow', 'Big', 'Slant', 'Doom', '3D-ASCII', 'Cyberlarge', 'Standard']
const DEFAULT_FONT = 'ANSI Shadow'

function parseArgs(argv) {
  const args = { text: null, font: DEFAULT_FONT, list: false, help: false }
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--text' || a === '-t') args.text = argv[++i]
    else if (a === '--font' || a === '-f') args.font = argv[++i]
    else if (a === '--list' || a === '-l') args.list = true
    else if (a === '--help' || a === '-h') args.help = true
  }
  return args
}

function printHelp() {
  console.log(`bin/gen-ascii-header — generate an ASCII banner

  --text  <string>   Text to render
  --font  <name>     One of: ${ALLOWED_FONTS.join(', ')}  (default: ${DEFAULT_FONT})
  --list             Preview "PROJECT" in every allowed font
  --help             Show this message
`)
}

function render(text, font) {
  return figlet.textSync(text, { font, horizontalLayout: 'default' })
}

function listFonts() {
  for (const font of ALLOWED_FONTS) {
    console.log(`── ${font} ──`)
    console.log(render('PROJECT', font))
    console.log()
  }
}

function main() {
  const args = parseArgs(process.argv)
  if (args.help) return printHelp()
  if (args.list) return listFonts()

  if (!args.text) {
    console.error('Error: --text is required (or use --list).')
    printHelp()
    process.exit(1)
  }
  if (!ALLOWED_FONTS.includes(args.font)) {
    console.error(`Error: --font must be one of: ${ALLOWED_FONTS.join(', ')}`)
    process.exit(1)
  }

  const banner = render(args.text, args.font)
  const cachePath = resolve(process.cwd(), '.claude/ascii-header.txt')
  mkdirSync(dirname(cachePath), { recursive: true })
  writeFileSync(cachePath, banner + '\n')
  console.log(banner)
  console.error(`\n(cached → ${cachePath})`)
}

main()
