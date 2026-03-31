import { execFile } from "child_process";
import { promisify } from "util";

const execFileAsync = promisify(execFile);

/**
 * Uses Claude Code CLI with MCP to query Pierre Finance.
 * Claude Code handles the MCP protocol internally.
 */
export async function queryPierreMcp(prompt: string): Promise<string> {
  try {
    const { stdout } = await execFileAsync(
      "claude",
      [
        "--print",
        "--max-turns", "1",
        prompt,
      ],
      {
        cwd: process.cwd(),
        timeout: 60000,
        env: {
          ...process.env,
          HOME: process.env.HOME || "/home/nextjs",
        },
      }
    );
    return stdout.trim();
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Claude CLI error";
    throw new Error(`MCP query failed: ${msg}`);
  }
}
