const { app, BrowserWindow, ipcMain } = require("electron");
const fs = require("fs/promises");
const path = require("path");

const CONFIG_NAME = "eraser.config";

function getRuntimeBaseDir() {
  if (!app.isPackaged) {
    return __dirname;
  }

  return process.env.PORTABLE_EXECUTABLE_DIR || path.dirname(app.getPath("exe"));
}

function getExecutablePath() {
  if (!app.isPackaged) {
    return path.join(getRuntimeBaseDir(), "eraser.exe");
  }

  return process.env.PORTABLE_EXECUTABLE_FILE || app.getPath("exe");
}

function getConfigPath() {
  return path.join(getRuntimeBaseDir(), CONFIG_NAME);
}

function normalizePath(targetPath) {
  return path.resolve(targetPath);
}

function isSameOrParentPath(basePath, targetPath) {
  const normalizedBase = normalizePath(basePath);
  const normalizedTarget = normalizePath(targetPath);
  const relative = path.relative(normalizedBase, normalizedTarget);
  return relative === "" || (!relative.startsWith("..") && !path.isAbsolute(relative));
}

function isProtectedTarget(targetPath) {
  const resolvedTarget = normalizePath(targetPath);
  const runtimeDir = getRuntimeBaseDir();
  const executablePath = getExecutablePath();
  const configPath = getConfigPath();

  if (resolvedTarget === normalizePath(runtimeDir)) {
    return true;
  }

  if (resolvedTarget === normalizePath(executablePath)) {
    return true;
  }

  if (resolvedTarget === normalizePath(configPath)) {
    return true;
  }

  if (isSameOrParentPath(resolvedTarget, runtimeDir)) {
    return true;
  }

  return false;
}

async function parseConfig() {
  const configPath = getConfigPath();
  const raw = await fs.readFile(configPath, "utf8");
  const baseDir = path.dirname(configPath);
  const seen = new Set();
  const targets = [];

  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();

    if (!trimmed || trimmed.startsWith("#") || trimmed.startsWith(";")) {
      continue;
    }

    const resolved = path.isAbsolute(trimmed) ? normalizePath(trimmed) : normalizePath(path.join(baseDir, trimmed));

    if (!seen.has(resolved)) {
      seen.add(resolved);
      targets.push(resolved);
    }
  }

  return { configPath, targets };
}

async function countRemovableEntries(targetPath) {
  const stat = await fs.lstat(targetPath);

  if (!stat.isDirectory()) {
    return 1;
  }

  const entries = await fs.readdir(targetPath, { withFileTypes: true });
  let count = 0;

  for (const entry of entries) {
    const entryPath = path.join(targetPath, entry.name);
    count += 1;

    if (entry.isDirectory()) {
      count += await countRemovableEntries(entryPath);
    }
  }

  return count;
}

async function eraseOneTarget(targetPath) {
  const stat = await fs.lstat(targetPath);

  if (stat.isDirectory()) {
    const removedCount = await countRemovableEntries(targetPath);
    const entries = await fs.readdir(targetPath);

    for (const entry of entries) {
      const entryPath = path.join(targetPath, entry);
      await fs.rm(entryPath, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 });
    }

    return {
      path: targetPath,
      kind: "directory",
      removedCount
    };
  }

  await fs.rm(targetPath, { force: true, maxRetries: 3, retryDelay: 100 });
  return {
    path: targetPath,
    kind: "file",
    removedCount: 1
  };
}

async function runErase() {
  const { targets } = await parseConfig();
  const results = [];
  let removedCount = 0;
  let skippedCount = 0;
  let errorCount = 0;

  for (const targetPath of targets) {
    if (isProtectedTarget(targetPath)) {
      skippedCount += 1;
      results.push({
        path: targetPath,
        status: "skipped",
        message: "프로그램 위치나 실행 파일을 지울 수 있는 경로라서 건너뛰었습니다."
      });
      continue;
    }

    try {
      const result = await eraseOneTarget(targetPath);
      removedCount += result.removedCount;
      results.push({
        path: targetPath,
        status: "removed",
        message: result.kind === "directory"
          ? `폴더 내부 ${result.removedCount}개 항목 삭제`
          : "파일 삭제 완료"
      });
    } catch (error) {
      if (error && error.code === "ENOENT") {
        skippedCount += 1;
        results.push({
          path: targetPath,
          status: "missing",
          message: "대상이 이미 없어서 건너뛰었습니다."
        });
        continue;
      }

      errorCount += 1;
      results.push({
        path: targetPath,
        status: "error",
        message: error.message
      });
    }
  }

  return {
    ok: true,
    removedCount,
    skippedCount,
    errorCount,
    results
  };
}

function createWindow() {
  const win = new BrowserWindow({
    width: 420,
    height: 240,
    resizable: false,
    maximizable: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.js")
    }
  });

  win.loadFile("index.html");
}

ipcMain.handle("run-erase", runErase);

app.whenReady().then(() => {
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
