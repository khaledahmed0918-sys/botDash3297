import { commands } from "../../client.js";
import { sendInfo } from "../../utils/reply.js";

commands.set("tclaim", async (message) => {
  await sendInfo(message, `تم استلام التيكت بواسطة ${message.author.username}.`);
});
