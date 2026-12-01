export type RunResult = { code: number | null; stdout: string; stderr: string; timedOut: boolean };
export type Runner = (cmd: string[], opts: { cwd: string; timeoutMs: number }) => Promise<RunResult>;

/** The only place the server spawns processes. On timeout: SIGKILL and return at once (a grandchild may hold the pipes). */
export const bunRunner: Runner = async (cmd, { cwd, timeoutMs }) => {
  const proc = Bun.spawn(cmd, { cwd, stdout: "pipe", stderr: "pipe" });
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<RunResult>((resolve) => {
    timer = setTimeout(() => {
      proc.kill(9);
      resolve({ code: null, stdout: "", stderr: "", timedOut: true });
    }, timeoutMs);
  });
  const done = Promise.all([new Response(proc.stdout).text(), new Response(proc.stderr).text(), proc.exited]).then(
    ([stdout, stderr, code]): RunResult => ({ code, stdout, stderr, timedOut: false }),
  );
  try {
    return await Promise.race([done, timeout]);
  } finally {
    clearTimeout(timer);
  }
};
