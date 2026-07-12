#!/usr/bin/env node
/**
 * Copies each workspace's .env.example to .env if one doesn't already exist yet.
 * Never overwrites a real .env — safe to re-run any time.
 */
const fs = require('node:fs');
const path = require('node:path');

const targets = [
  path.join(__dirname, '..', '.env'),
  path.join(__dirname, '..', 'backend', '.env'),
  path.join(__dirname, '..', 'frontend', '.env'),
];

for (const envPath of targets) {
  const examplePath = `${envPath}.example`;

  if (!fs.existsSync(examplePath)) {
    continue;
  }

  if (fs.existsSync(envPath)) {
    console.log(`skip   ${path.relative(process.cwd(), envPath)} (already exists)`);
    continue;
  }

  fs.copyFileSync(examplePath, envPath);
  console.log(`created ${path.relative(process.cwd(), envPath)}`);
}

console.log('\nDone. Fill in real secrets before running `npm run dev`.');
