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
app.message(/^(Who runs this channel?)*/i, async ({ say }) => {
  await say(`I do. You just rent space in my logs.`);
});
// The echo command simply echoes on command
app.command('/echo', async ({ command, ack, respond }) => {
  // Acknowledge command request
  await ack();

  await respond(`${command.text}`);
});