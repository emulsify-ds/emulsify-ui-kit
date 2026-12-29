/** @file Keep second attempts visible in local logs and the Actions summary. */
import { appendFileSync } from 'node:fs';

export function reportRecheck(message) {
  console.warn(message);
  if (process.env.GITHUB_STEP_SUMMARY) {
    const line = message.replace(/[\r\n`]/gu, ' ');
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, `- \`${line}\`\n`);
  }
}
