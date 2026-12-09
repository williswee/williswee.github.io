const WORKFLOW_URL =
  'https://api.github.com/repos/williswee/williswee.github.io/actions/workflows/publish-scheduled-gratitude.yml/dispatches';

async function triggerWorkflow(env, dryRun = false) {
  if (!env.GITHUB_PAT) {
    throw new Error('Missing GITHUB_PAT secret');
  }

  const response = await fetch(WORKFLOW_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.GITHUB_PAT}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
      'User-Agent': 'williswee-gratitude-cron',
      'X-GitHub-Api-Version': '2022-11-28',
    },
    body: JSON.stringify({
      ref: 'main',
      inputs: { dry_run: String(dryRun) },
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`GitHub dispatch failed (${response.status}): ${body}`);
  }

  return { status: response.status, dryRun };
}

export default {
  async scheduled(event, env, ctx) {
    ctx.waitUntil(
      triggerWorkflow(env, false)
        .then((result) => {
          console.log('Dispatched gratitude workflow', {
            cron: event.cron,
            scheduledTime: event.scheduledTime,
            ...result,
          });
        })
        .catch((error) => {
          console.error('Failed to dispatch gratitude workflow', {
            cron: event.cron,
            scheduledTime: event.scheduledTime,
            error: error instanceof Error ? error.message : String(error),
          });
          throw error;
        })
    );
  },
};
