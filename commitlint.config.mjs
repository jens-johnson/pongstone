// Conventional Commits — https://www.conventionalcommits.org
//
// Format: <type>(<scope>)?: <subject>
// Types : feat, fix, docs, style, refactor, perf, test, build, ci, chore, revert
// Scope : optional, lower-case, hyphenated (e.g. `feat(auth): …`)
//
// Drives release-please's automatic version bumps + changelog generation.

export default {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'type-enum': [
      2,
      'always',
      [
        'feat',
        'fix',
        'docs',
        'style',
        'refactor',
        'perf',
        'test',
        'build',
        'ci',
        'chore',
        'revert',
      ],
    ],
    'subject-case': [2, 'never', ['pascal-case', 'upper-case']],
    'header-max-length': [2, 'always', 100],
    'body-leading-blank': [2, 'always'],
    'footer-leading-blank': [2, 'always'],
  },
}
