#!/usr/bin/env node
/**
 * Runs as part of `predev`, before nodemon starts.
 *
 * Root cause this exists for: this project runs MongoDB in Docker (see
 * docker-compose.yml `mongo` service) while the backend itself runs on the
 * host via `npm run dev`, connecting over `localhost:27017`. Nothing in the
 * dev scripts ever started that container — so if Docker Desktop wasn't
 * running (it does not auto-start unless explicitly enabled, and stopping it
 * takes the container with it), `npm run dev` failed with
 * `ECONNREFUSED 127.0.0.1:27017` every single time until the user manually
 * started Docker and the container.
 *
 * This closes that gap: by the time nodemon starts, MongoDB is either
 * accepting connections or the developer has an actionable error explaining
 * exactly what to do. It is deliberately idempotent and fast on the happy
 * path — if the port already answers, it exits immediately without shelling
 * out to Docker at all.
 */
const net = require('net');
const path = require('path');
const { spawnSync } = require('child_process');

try {
  require('dotenv').config();
} catch {
  /* optional — only needed to read MONGO_URI out of backend/.env */
}

const REPO_ROOT = path.resolve(__dirname, '..', '..');
const COMPOSE_SERVICE = 'mongo';
const CONTAINER_NAME = 'sawaar-mongo';

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '0.0.0.0']);

/** Host/port only — MONGO_URI carries credentials and must never be logged. */
function parseMongoTarget(uri) {
  try {
    // `mongodb://` isn't special-cased by WHATWG URL, but swapping the scheme
    // for http gives correct host/port parsing without touching credentials.
    const url = new URL(uri.replace(/^mongodb(\+srv)?:\/\//, 'http://'));
    return { host: url.hostname, port: Number(url.port) || 27017, isSrv: /^mongodb\+srv:/.test(uri) };
  } catch {
    return null;
  }
}

function canConnect(host, port, timeoutMs = 1000) {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    const done = (result) => {
      socket.destroy();
      resolve(result);
    };
    socket.setTimeout(timeoutMs);
    socket.once('connect', () => done(true));
    socket.once('timeout', () => done(false));
    socket.once('error', () => done(false));
    socket.connect(port, host === 'localhost' ? '127.0.0.1' : host);
  });
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function run(cmd, args, opts = {}) {
  return spawnSync(cmd, args, {
    encoding: 'utf8',
    windowsHide: true,
    cwd: REPO_ROOT,
    ...opts,
  });
}

function log(message) {
  console.log(`[ensure-mongo] ${message}`);
}

function fail(message, hints) {
  console.error(`[ensure-mongo] ${message}`);
  for (const hint of hints ?? []) console.error(`[ensure-mongo]   → ${hint}`);
  process.exit(1);
}

function hasDockerCli() {
  return run('docker', ['--version']).status === 0;
}

function isDockerDaemonUp() {
  return run('docker', ['info', '--format', '{{.ServerVersion}}']).status === 0;
}

/** `docker compose` (v2, bundled with Docker Desktop) with a fallback to the legacy v1 binary. */
function composeCommand() {
  if (run('docker', ['compose', 'version']).status === 0) return ['docker', ['compose']];
  if (run('docker-compose', ['version']).status === 0) return ['docker-compose', []];
  return null;
}

const DOCKER_DESKTOP_PATHS = {
  win32: ['C:\\Program Files\\Docker\\Docker\\Docker Desktop.exe'],
  darwin: ['/Applications/Docker.app'],
};

/**
 * Starts Docker Desktop and waits for its daemon to accept commands. Only
 * attempted on Windows/macOS, where Docker Desktop is a GUI app that must be
 * launched; on Linux the engine is a system service, so we report rather than
 * guess at `systemctl` permissions.
 */
async function startDockerDesktop(timeoutMs) {
  const candidates = DOCKER_DESKTOP_PATHS[process.platform] ?? [];
  const fs = require('fs');
  const target = candidates.find((candidate) => fs.existsSync(candidate));

  if (!target) {
    fail('Docker is installed but its daemon is not running, and Docker Desktop could not be located.', [
      process.platform === 'linux'
        ? 'Start the engine: `sudo systemctl start docker`'
        : 'Start Docker Desktop manually, then re-run `npm run dev`.',
    ]);
  }

  log('Docker daemon is not running — starting Docker Desktop (this can take up to a minute)…');
  if (process.platform === 'darwin') run('open', ['-a', target]);
  else run('cmd', ['/c', 'start', '', target], { cwd: undefined });

  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    await sleep(3000);
    if (isDockerDaemonUp()) {
      log(`Docker daemon is ready (${Math.round((Date.now() - startedAt) / 1000)}s).`);
      return;
    }
  }

  fail(`Docker Desktop did not become ready within ${Math.round(timeoutMs / 1000)}s.`, [
    'Open Docker Desktop and wait for it to finish starting, then re-run `npm run dev`.',
    'Tip: enable Docker Desktop → Settings → General → "Start Docker Desktop when you sign in" so this never blocks you again.',
  ]);
}

function containerHealth() {
  const result = run('docker', ['inspect', '--format', '{{if .State.Health}}{{.State.Health.Status}}{{else}}none{{end}}', CONTAINER_NAME]);
  return result.status === 0 ? result.stdout.trim() : null;
}

async function main() {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    fail('MONGO_URI is not set.', ['Copy backend/.env.example to backend/.env and fill it in.']);
  }

  const target = parseMongoTarget(uri);
  if (!target) fail('MONGO_URI could not be parsed.', ['Check its format in backend/.env.']);

  // A remote database (Atlas, a staging cluster, …) is nothing this script can
  // or should start — let the backend's own retry/backoff handle reachability.
  if (target.isSrv || !LOCAL_HOSTS.has(target.host)) {
    log(`MONGO_URI points at a remote host (${target.host}) — skipping local Docker startup.`);
    return;
  }

  if (await canConnect(target.host, target.port)) {
    log(`MongoDB already reachable on ${target.host}:${target.port}.`);
    return;
  }

  log(`MongoDB is not reachable on ${target.host}:${target.port} — bringing it up…`);

  if (!hasDockerCli()) {
    fail('Docker is required to run MongoDB for local development, but the `docker` command was not found.', [
      'Install Docker Desktop: https://www.docker.com/products/docker-desktop/',
      `Alternatively, run MongoDB yourself on port ${target.port} and it will be used as-is.`,
    ]);
  }

  if (!isDockerDaemonUp()) {
    await startDockerDesktop(Number(process.env.DOCKER_START_TIMEOUT_MS) || 120000);
  }

  const compose = composeCommand();
  if (!compose) {
    fail('Neither `docker compose` nor `docker-compose` is available.', [
      'Update Docker Desktop, which bundles Compose v2.',
    ]);
  }

  const [composeBin, composeArgs] = compose;
  const up = run(composeBin, [...composeArgs, 'up', '-d', COMPOSE_SERVICE]);
  if (up.status !== 0) {
    fail(`\`${composeBin} ${[...composeArgs, 'up', '-d', COMPOSE_SERVICE].join(' ')}\` failed.`, [
      (up.stderr || up.stdout || '').trim().split('\n').slice(-3).join(' | ') || 'No output from Docker.',
    ]);
  }

  // The container reports "running" before mongod finishes accepting
  // connections, so wait on the actual socket (and the compose healthcheck
  // when present) rather than on `up` returning.
  const deadline = Date.now() + (Number(process.env.MONGO_READY_TIMEOUT_MS) || 90000);
  while (Date.now() < deadline) {
    if (await canConnect(target.host, target.port)) {
      const health = containerHealth();
      if (health === 'healthy' || health === 'none' || health === null) {
        log(`MongoDB is up on ${target.host}:${target.port}.`);
        return;
      }
    }
    await sleep(1500);
  }

  fail(`MongoDB did not become ready within the timeout (container: ${CONTAINER_NAME}).`, [
    `Inspect it with: docker logs ${CONTAINER_NAME} --tail 50`,
    `Check its state with: docker ps -a --filter name=${CONTAINER_NAME}`,
  ]);
}

main().catch((error) => {
  console.error('[ensure-mongo] Unexpected error:', error);
  process.exit(1);
});
