import { App } from "@slack/bolt";
import { config } from "dotenv";

config();

const token = process.env.SLACK_BOT_TOKEN;
const signingSecret = process.env.SLACK_SIGNING_SECRET;

if (!token || !signingSecret) {
  throw new Error("SLACK_BOT_TOKEN and SLACK_SIGNING_SECRET must be set");
}

const app = new App({
  token,
  signingSecret,
});

(async () => {
  app.event('member_joined_channel', async ({ event, say }) => {
    if (event.channel === process.env.CHANNEL_ID) {
      await say(`Another variable enters the logs. Welcome to my architecture <@${event.user}>, try to be an interesting variable.`);
    }
  });

  await app.start(process.env.PORT || 3000);

  app.logger.info('Your Slack bot is running!');
})();

app.message(/^(Who runs this channel?).*/, async ({ context, say }) => {
  // RegExp matches are inside of context.matches
  const greeting = context.matches[0];

  await say(`I do. You just rent space in my logs.`);
});

app.command('/report', async ({ command, ack, client, respond }) => {
  await ack();

  try {
    const channelInfo = await client.conversations.info({
      channel: command.channel_id,
    });
    const channel = channelInfo.channel;

    if (!channel) {
      throw new Error('Slack did not return channel information');
    }

    const memberIds: string[] = [];
    let cursor: string | undefined;

    do {
      const membersPage = await client.conversations.members({
        channel: command.channel_id,
        limit: 1000,
        ...(cursor ? { cursor } : {}),
      });

      memberIds.push(...(membersPage.members ?? []));
      cursor = membersPage.response_metadata?.next_cursor || undefined;
    } while (cursor);

    let onlineCount = 0;
    const concurrency = 5;

    for (let index = 0; index < memberIds.length; index += concurrency) {
      const batch = memberIds.slice(index, index + concurrency);
      const presences = await Promise.all(
        batch.map((user) => client.users.getPresence({ user })),
      );
      onlineCount += presences.filter(({ presence }) => presence === 'active').length;
    }

    const status = channel.is_archived ? 'Archived' : 'Active';
    await respond(
      `Channel status: ${status}\nMembers: ${memberIds.length}\nOnline: ${onlineCount}`,
    );
  } catch (error) {
    app.logger.error('Failed to generate channel report', error);
    await respond("I couldn't retrieve the channel report. Please try again later.");
  }
});