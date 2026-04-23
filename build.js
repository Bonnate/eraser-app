const { spawnSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const projectDir = __dirname;
const builderCli = path.join(projectDir, "node_modules", "electron-builder", "cli.js");
const distDir = path.join(projectDir, "dist");

const buildResult = spawnSync(process.execPath, [builderCli, "--win", "portable"], {
  cwd: projectDir,
  stdio: "inherit"
});

if (buildResult.status !== 0) {
  process.exit(buildResult.status || 1);
}

for (const fileName of ["eraser.config", "README.md"]) {
  fs.copyFileSync(path.join(projectDir, fileName), path.join(distDir, fileName));
}
