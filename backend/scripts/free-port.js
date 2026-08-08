#!/usr/bin/env node
/**
 * Runs as `predev`, before nodemon starts.
 *
 * Root cause this exists for: `npm run dev` nests several process layers on
 * Windows — cmd.exe -> npm-cli -> cmd.exe -> nodemon -> cmd.exe -> ts-node
 * (and the same again under `concurrently` for the root-level `npm run dev`).
 * Closing a terminal tab or stopping a task kills only the top process;
 * Windows does not propagate that down through nested cmd.exe wrappers to the
 * leaf ts-node process unless the whole tree is killed explicitly. The result
 * is an orphaned ts-node process that keeps listening on PORT long after the
 * terminal it was started from is gone, so the next `npm run dev` fails with
 * EADDRINUSE.
 *
 * This script closes that gap at the source: before nodemon tries to bind
 * PORT, check whether something is already listening on it, and if that
 * something is a leftover `node.exe` process, stop it first. Anything that
 * is NOT a Node process is left strictly alone and reported as a hard error
 * — this must never kill an unrelated program that happens to be using the
 * port.
 *
 * Occupancy is checked via netstat/lsof, NOT by trying to bind the port
 * ourselves. A `net.createServer().listen()` probe was tried first and
 * silently lied: Windows does not enforce exclusive TCP binds by default, so
 * a second process can often bind "successfully" to a port something else is
 * already listening on. netstat reports the real socket table regardless.
 */
const { execFileSync } = require('child_process');

// Only needed to resolve the backend's PORT from backend/.env. When a port is
// passed explicitly (the frontend calls this with 5173), dotenv is irrelevant —
// and it may not even resolve from another workspace, so never hard-fail on it.
try {
  require('dotenv').config();
} catch {
  /* optional */
}

// Accepts ports as CLI args (`node free-port.js 5173`), falling back to the
// backend's own PORT. The frontend needs the same treatment: Vite runs with
// `strictPort`, so a stale dev server on 5173 stops the new one dead rather
// than silently drifting to 5174 and breaking CORS.
const PORTS = process.argv.slice(2).length
  ? process.argv.slice(2).map(Number).filter((port) => Number.isInteger(port) && port > 0)
  : [Number(process.env.PORT) || 5050];

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function run(cmd, args) {
  try {
    return execFileSync(cmd, args, { encoding: 'utf8', windowsHide: true });
  } catch (error) {
    // Non-zero exit (e.g. no matches found) is a normal "nothing there" case for these tools.
    return error.stdout ? String(error.stdout) : '';
  }
}

/** Returns the set of distinct PIDs LISTENING on `port`, Windows. */
function listeningPidsWindows(port) {
  const output = run('netstat.exe', ['-ano', '-p', 'TCP']);
  const pids = new Set();
  for (const line of output.split('\n')) {
    const cols = line.trim().split(/\s+/);
    if (cols.length < 4) continue;
    const [proto, localAddr, , state, pid] = cols;
    if (proto !== 'TCP') continue;
    if (state !== 'LISTENING') continue;
    if (!localAddr.endsWith(`:${port}`)) continue;
    const pidCol = pid ?? cols[cols.length - 1];
    if (/^\d+$/.test(pidCol)) pids.add(pidCol);
  }
  return [...pids];
}

/** Returns the set of distinct PIDs LISTENING on `port`, macOS/Linux. */
function listeningPidsPosix(port) {
  const output = run('lsof', ['-t', '-nP', `-iTCP:${port}`, '-sTCP:LISTEN']);
  return output
    .split('\n')
    .map((line) => line.trim())
    .filter((pid) => /^\d+$/.test(pid));
}

function listeningPids(port) {
  return process.platform === 'win32' ? listeningPidsWindows(port) : listeningPidsPosix(port);
}

function isNodeProcessWindows(pid) {
  const output = run('tasklist.exe', ['/FI', `PID eq ${pid}`, '/FO', 'CSV', '/NH']);
  return output.toLowerCase().startsWith('"node.exe"');
}

function isNodeProcessPosix(pid) {
  const output = run('ps', ['-p', pid, '-o', 'comm=']);
  return output.trim().toLowerCase().includes('node');
}

function isNodeProcess(pid) {
  return process.platform === 'win32' ? isNodeProcessWindows(pid) : isNodeProcessPosix(pid);
}

function killWindows(pid) {
  // /T kills the whole subtree — this is exactly what a normal shutdown failed to do.
  run('taskkill.exe', ['/PID', pid, '/T', '/F']);
}

function killPosix(pid) {
  run('kill', ['-9', pid]);
}

function kill(pid) {
  return process.platform === 'win32' ? killWindows(pid) : killPosix(pid);
}

async function freePort(port) {
  const pids = listeningPids(port);
  if (pids.length === 0) return;

  for (const pid of pids) {
    if (!isNodeProcess(pid)) {
      console.error(
        `[free-port] Port ${port} is held by PID ${pid}, which is NOT a Node process. ` +
          `Refusing to kill it automatically — please free the port manually or change the configured port.`,
      );
      process.exit(1);
    }
  }

  for (const pid of pids) {
    console.warn(
      `[free-port] Port ${port} is still held by a stale Node process (PID ${pid}) from a previous ` +
        `dev session that was not shut down cleanly. Stopping it before starting…`,
    );
    kill(pid);
  }

  for (let i = 0; i < 20; i++) {
    await sleep(250);
    if (listeningPids(port).length === 0) {
      console.log(`[free-port] Port ${port} is now free — continuing startup.`);
      return;
    }
  }

  console.error(
    `[free-port] Could not free port ${port} automatically after stopping stale processes. Startup aborted.`,
  );
  process.exit(1);
}

async function main() {
  for (const port of PORTS) {
    await freePort(port);
  }
}

main().catch((error) => {
  console.error('[free-port] Unexpected error while checking the port:', error);
  process.exit(1);
});
