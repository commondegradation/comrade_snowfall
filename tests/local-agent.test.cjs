const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { LocalAiAgent } = require("../electron/local-agent.cjs");

async function createAgent(t) {
  const temporaryRoot = await fs.mkdtemp(path.join(os.tmpdir(), "snowfall-agent-"));
  const root = await fs.realpath(temporaryRoot);
  t.after(() => fs.rm(temporaryRoot, { recursive: true, force: true }));
  const events = [];
  const resolveProjectPath = (input, { allowRoot = false } = {}) => {
    if (typeof input !== "string" || input.includes("\0")) throw new Error("Invalid project path.");
    const target = path.resolve(root, input);
    const relative = path.relative(root, target);
    if ((!allowRoot && !relative) || relative === ".." || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) {
      throw new Error("Path outside project.");
    }
    return target;
  };
  const assertInsideProject = async (target, { allowMissing = false } = {}) => {
    let realPath;
    try {
      realPath = await fs.realpath(target);
    } catch (error) {
      if (!allowMissing || error.code !== "ENOENT") throw error;
      return assertInsideProject(path.dirname(target));
    }
    const relative = path.relative(root, realPath);
    if (relative === ".." || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) throw new Error("Path outside project.");
    return realPath;
  };
  const ensureProjectDirectory = async (directory) => {
    await fs.mkdir(directory, { recursive: true });
    return directory;
  };
  const agent = new LocalAiAgent({
    resolveProjectPath,
    assertInsideProject,
    ensureProjectDirectory,
    projectSnapshot: async () => ({ files: ["src/main.js"] }),
    emit: (event) => events.push(event)
  });
  return { agent, root, events };
}

test("file edits are only written after an explicit approval", async (t) => {
  const { agent, root, events } = await createAgent(t);
  const file = path.join(root, "src", "main.js");
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, "old contents");

  const staged = await agent.proposeFileEdit("src/main.js", "Improve the example", "new contents");
  assert.equal(await fs.readFile(file, "utf8"), "old contents");
  assert.equal(events.at(-1).type, "proposal");
  assert.equal(events.at(-1).proposalType, "file");

  const applied = await agent.applyFileChange(staged.proposalId);
  assert.equal(applied.filePath, "src/main.js");
  assert.equal(await fs.readFile(file, "utf8"), "new contents");
});

test("file edits reject stale content and paths outside the project", async (t) => {
  const { agent, root } = await createAgent(t);
  const file = path.join(root, "src", "main.js");
  const outside = await fs.mkdtemp(path.join(os.tmpdir(), "snowfall-outside-"));
  t.after(() => fs.rm(outside, { recursive: true, force: true }));
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, "before");
  let symlinkAvailable = true;
  try {
    await fs.symlink(outside, path.join(root, "src", "escape"), "dir");
  } catch (error) {
    if (!["EPERM", "EACCES", "ENOSYS"].includes(error.code)) throw error;
    symlinkAvailable = false;
  }
  const staged = await agent.proposeFileEdit("src/main.js", "Change it", "proposal");
  await fs.writeFile(file, "edited elsewhere");
  await assert.rejects(agent.applyFileChange(staged.proposalId), /changed after the proposal/);
  assert.equal(await fs.readFile(file, "utf8"), "edited elsewhere");
  await assert.rejects(agent.proposeFileEdit("../outside.js", "Escape", "no"), /Hidden paths|relative path/);
  if (symlinkAvailable) {
    await assert.rejects(agent.proposeFileEdit("src/escape/new.js", "Escape through a symlink", "no"), /outside project/);
  }
  await assert.rejects(agent.proposeFileEdit(".env", "Read secret", "no"), /Hidden paths/);
});
