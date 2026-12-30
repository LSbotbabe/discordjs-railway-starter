const fs = require("node:fs");
const path = require("node:path");
const {
  Client,
  Collection,
  Events,
  ActionRowBuilder,
ButtonBuilder,
ButtonStyle,
StringSelectMenuBuilder,
  GatewayIntentBits,
  Partials,
  REST,
  Routes,
} = require("discord.js");
const gameManager = require("./commands/gameManager");
const gameInteractions = require("./commands/gameInteractions");
const RSVP_FILE = "/data/party-rsvps.json";
const token = process.env.DISCORD_TOKEN;
if (!token) {
  console.error(
    "DISCORD_TOKEN is not set. Add it as a service variable in Railway: " +
      "Discord Developer Portal -> your application -> Bot -> Reset Token."
  );
  process.exit(1);
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildMessageReactions,
    GatewayIntentBits.MessageContent,
  ],
   partials: [

    Partials.Message,

    Partials.Channel,

    Partials.Reaction,

  ],
});
client.commands = new Collection();
client.partyRSVPs = new Map();

try {
  if (fs.existsSync(RSVP_FILE)) {
    const saved = JSON.parse(fs.readFileSync(RSVP_FILE, "utf8"));
    client.partyRSVPs = new Map(Object.entries(saved));
    console.log("Party RSVPs loaded successfully!");
  }
} catch (error) {
  console.error("Error loading party RSVPs:", error);
}
// Load every command file next to this one, so the working directory does not matter.
const commandsDir = path.join(__dirname, "commands");
const payload = [];
for (const file of fs.readdirSync(commandsDir).filter((f) => f.endsWith(".js"))) {
  const command = require(path.join(commandsDir, file));
  if (!command?.data || typeof command.execute !== "function") {
    console.warn(`Skipping ${file}: it must export { data, execute }.`);
    continue;
  }
  client.commands.set(command.data.name, command);
  payload.push(command.data.toJSON());
}

client.once(Events.ClientReady, async (c) => {
  console.log(`Logged in as ${c.user.tag}`);
  try {
    const rest = new REST({ version: "10" }).setToken(token);
    await rest.put(Routes.applicationCommands(c.user.id), { body: payload });
    console.log(`Registered ${payload.length} slash command(s): ${payload.map((p) => "/" + p.name).join(", ")}`);
    console.log("Global commands can take a few minutes to appear in Discord.");
  } catch (error) {
    console.error("Failed to register slash commands:", error.message);
  }
});
// 🎂 LS BOT BABE - AUTOMATIC BIRTHDAYS
const BIRTHDAY_CHANNEL_ID = "1554976609910522028";
const BIRTHDAY_FILE = "/data/birthdays.json";
const BIRTHDAY_SENT_FILE = "/data/birthday-sent.json";
let lastBirthdayCheck = "";
let birthdayCheckRunning = false;
async function checkBirthdays() {
  const now = new Date();

  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Los_Angeles",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    hourCycle: "h23"
  }).formatToParts(now);

  const get = type =>
    Number(parts.find(p => p.type === type).value);

  const year = get("year");
  const month = get("month");
  const day = get("day");
  const hour = get("hour");

  if (hour < 8) return;

  const today = `${year}-${month}-${day}`;
if (lastBirthdayCheck === today) return;
if (birthdayCheckRunning) return;
birthdayCheckRunning = true;

  if (!fs.existsSync(BIRTHDAY_FILE)) {
  birthdayCheckRunning = false;
  return;
}

  try {
    const birthdays = JSON.parse(
      fs.readFileSync(BIRTHDAY_FILE, "utf8")
    );

    const channel = await client.channels.fetch(
      BIRTHDAY_CHANNEL_ID
    );

    if (!channel?.isTextBased()) return;

   const sentUsers = new Set(
  fs.existsSync(BIRTHDAY_SENT_FILE)
    ? (() => {
        const saved = JSON.parse(
          fs.readFileSync(BIRTHDAY_SENT_FILE, "utf8")
        );
        return saved.date === today ? (saved.users || []) : [];
      })()
    : []
);
    for (const [userId, birthday] of Object.entries(birthdays)) {
      if (birthday.month !== month || birthday.day !== day) {
        continue;
      }
if (sentUsers.has(userId)) continue;
      const message =
        "🎂IT'S YOUR SPECIAL DAY!💖\n\n" +
        "🎉✨Attention, Lit Sessions family!!✨🎉\n" +
        `Today we're celebrating our very own <@${userId}>!!🥳🎈\n` +
        "💕Another year older, another year\n" +
        "more fabulous!\n" +
        "May your day be filled with love, laughter, blessings, good vibes, and a whole lot of <:Lit:1544543069217620029> moments!🔥🥂\n" +
        "🎁Everyone show our birthday star\n" +
        "some LOVE!!\n" +
        "💋 XOXO, <:LS:1544525450574041088> Bot Babe 💋";

      await channel.send({
        content: message,
        allowedMentions: { users: [userId] }
      });
      sentUsers.add(userId);
fs.writeFileSync(
  BIRTHDAY_SENT_FILE,
  JSON.stringify({
    date: today,
    users: [...sentUsers]
  })
);
    }

  fs.writeFileSync(
  BIRTHDAY_SENT_FILE,
  JSON.stringify({
    date: today,
    users: [...sentUsers]
  })
);
lastBirthdayCheck = today;
  } catch (error) {
  console.error("Birthday announcement error:", error);
} finally {
  birthdayCheckRunning = false;
}
}

client.once(Events.ClientReady, () => {
  checkBirthdays();
  setInterval(checkBirthdays, 60 * 1000);
});
client.on(Events.InteractionCreate, async (interaction) => {

    // 🌈 LS UNO — DIRECT CARD BUTTONS
  if (await require("./commands/uno").handleInteraction?.(interaction)) {
    return;
  }
  
  // 🎮 LS Bot Babe — Game Buttons
  if (await gameInteractions.handleGameInteraction(interaction)) {
    return;
  }
 
  // Slash commands
  if (interaction.isChatInputCommand()) {
    const command = client.commands.get(interaction.commandName);
    if (!command) return;

    try {
      await command.execute(interaction, client);
    } catch (error) {
      console.error(`Command /${interaction.commandName} failed:`, error);

      const reply = {
        content: "Something went wrong while running that command.",
        ephemeral: true,
      };

      if (interaction.replied || interaction.deferred) {
        await interaction.followUp(reply);
      } else {
        await interaction.reply(reply);
      }
    }
    return;
  }

  // Wave button
if (
  interaction.isButton() &&
  interaction.customId.startsWith("lit_wave_")
) {
  const newMemberId = interaction.customId.replace("lit_wave_", "");
  if (interaction.user.id === newMemberId) {
  await interaction.reply({
    content: "😂 You can't wave at yourself! This button is for everyone else to welcome you.",
    ephemeral: true
  });
  return;
}
const serverStickers = await interaction.guild.stickers.fetch();

const waveStickerNames = [
  "Coastal Cutie",
  "Dripster",
  "Dandy",
  "Sunny Dee",
  "Influencer",
  "Girl Next Door",
  "Go Girl",
  "Buddy",
  "Dripster1",
  "Agent 51",
  "Jawsie",
  "Frank Furter",
  "Moo Bert T-Bone"
];

const availableWaveStickers = serverStickers.filter(
  sticker => waveStickerNames.includes(sticker.name)
);

const randomSticker = availableWaveStickers.random();
await interaction.deferUpdate();

if (randomSticker) {
  await interaction.channel.send({
    content: `👋 <@${interaction.user.id}> waved at <@${newMemberId}>!`,
    stickers: [randomSticker.id]
  });
}

  return;
}
  
  
  // Verify button
  if (
    interaction.isButton() &&
    interaction.customId === "lit_verify_open"
  ) {
    await interaction.showModal({
      custom_id: "lit_verify_submit",
      title: "Lit Sessions Verification",
      components: [
        {
          type: 1,
          components: [
            {
              type: 4,
              custom_id: "game_name",
              label: "Sunday City Game Name",
              style: 1,
              required: true,
              max_length: 50,
            },
          ],
        },
        {
          type: 1,
          components: [
            {
              type: 4,
              custom_id: "game_tag",
              label: "Sunday City Game Tag",
              style: 1,
              required: true,
              max_length: 50,
            },
          ],
        },
      ],
    });
    return;
  }
// 🌎 Translation language menu
if (
  interaction.isButton() &&
  interaction.customId.startsWith("translate_")
) {
  const menu = new StringSelectMenuBuilder()
  .setCustomId(interaction.customId.replace("translate_", "translate_select_"))
    .setPlaceholder("🌎 Choose your language")
    .addOptions(
      { label: "English", value: "en", emoji: "🇺🇸" },
      { label: "Spanish", value: "es", emoji: "🇲🇽" },
      { label: "French", value: "fr", emoji: "🇫🇷" },
      { label: "Portuguese", value: "pt", emoji: "🇧🇷" },
      { label: "German", value: "de", emoji: "🇩🇪" },
      { label: "Italian", value: "it", emoji: "🇮🇹" },
      { label: "Arabic", value: "ar", emoji: "🇸🇦" },
      { label: "Chinese", value: "zh", emoji: "🇨🇳" },
      { label: "Japanese", value: "ja", emoji: "🇯🇵" },
      { label: "Korean", value: "ko", emoji: "🇰🇷" },
      { label: "Hindi", value: "hi", emoji: "🇮🇳" },
      { label: "Russian", value: "ru", emoji: "🇷🇺" },
      { label: "Tagalog", value: "tl", emoji: "🇵🇭" },
      { label: "Vietnamese", value: "vi", emoji: "🇻🇳" },
      { label: "Turkish", value: "tr", emoji: "🇹🇷" }
    );

  const row = new ActionRowBuilder().addComponents(menu);

  await interaction.reply({
    content: "🌎 Select the language you'd like!",
    components: [row],
    ephemeral: true,
  });

  return;
}
  // Handle translation language selection
if (
  interaction.isStringSelectMenu() &&
  interaction.customId.startsWith("translate_select_")
) {
  const language = interaction.values[0];

  await interaction.deferReply({ ephemeral: true });

try {
  const messageId = interaction.customId.replace("translate_select_", "");
  const original = await interaction.channel.messages.fetch(messageId);

  const url = "https://api.mymemory.translated.net/get?" +
    new URLSearchParams({
      q: original.content,
      langpair: `en|${language}`,
    });

  const response = await fetch(url);
  if (!response.ok) throw new Error("Translation service unavailable");

  const data = await response.json();
  if (data.responseStatus !== 200 || !data.responseData?.translatedText) {
    throw new Error("Translation failed");
  }

  await interaction.editReply({
    content: `🌎 **Translation:**\n${data.responseData.translatedText}`,
  });
} catch (error) {
  console.error("Translation error:", error);
  await interaction.editReply({
    content: "❌ Translation failed. Please try again.",
  });
}

  return;
}
// Party RSVP buttons
if (
  interaction.isButton() &&
  ["party_going", "party_decline", "party_maybe"].includes(interaction.customId)
) {
  const message = interaction.message;
  const oldEmbed = message.embeds[0];
  const partyKey = message.id;
  if (message.author.id !== client.user.id) {
  await interaction.reply({
    content: "💎 Please open the original party message to RSVP. Forwarded copies cannot accept RSVPs.",
    ephemeral: true,
  });
  return;
}
  if (!oldEmbed) {
    await interaction.reply({
      content: "❌ I couldn't find this party RSVP.",
      ephemeral: true,
    });
    return;
  }

  // Read party capacity from the PARTY SPOTS field
  const spotsField = oldEmbed.fields.find(
    field => field.name === "👥 Headcount"
  );

  const maxSpots = spotsField
    ? parseInt(spotsField.value.split("/")[1])
    : 100;

  // Store RSVP lists using Discord user IDs
  if (!client.partyRSVPs) {
    client.partyRSVPs = new Map();
  }

  let party = client.partyRSVPs.get(partyKey);

  if (!party) {
    party = {
      going: [],
      maybe: [],
      declined: [],
      waitlist: [],
      maxSpots: maxSpots,
    };

    client.partyRSVPs.set(partyKey, party);
  }

  const userId = interaction.user.id;

  // Remove person from every list first
  party.going = party.going.filter(id => id !== userId);
  party.maybe = party.maybe.filter(id => id !== userId);
  party.declined = party.declined.filter(id => id !== userId);
  party.waitlist = party.waitlist.filter(id => id !== userId);

  let responseMessage = "";

  if (interaction.customId === "party_going") {
    if (party.going.length < party.maxSpots) {
      party.going.push(userId);
      responseMessage = "✅ You're going! See you at the party! 🔥";
    } else {
      party.waitlist.push(userId);
      responseMessage =
        "⏳ The party is full, babe! You've been added to the waitlist.";
    }
  }

  if (interaction.customId === "party_maybe") {
    party.maybe.push(userId);
    responseMessage = "❓ You've been added as Maybe!";
  }

  if (interaction.customId === "party_decline") {
    party.declined.push(userId);
    responseMessage = "❌ RSVP updated — you can't make this one.";
  }

  // If a Going spot opened, move first waitlisted person up
  while (
    party.going.length < party.maxSpots &&
    party.waitlist.length > 0
  ) {
    const promotedUser = party.waitlist.shift();
    party.going.push(promotedUser);
  }

const names = async ids => {
  if (!ids.length) return "Nobody yet";

  const members = await Promise.all(
    ids.map(id =>
      interaction.guild.members.fetch(id).catch(() => null)
    )
  );

  return members
    .map((member, i) =>
      member ? member.displayName : `User ${ids[i]}`
    )
    .join("\n");
};
  const updatedFields = await Promise.all(oldEmbed.fields.map(async field => {
    if (field.name === "👥 Headcount") {
      return {
        name: field.name,
        value: `${party.going.length}/${party.maxSpots}`,
        inline: field.inline,
      };
    }

    if (field.name === "✅ Yes") {
      return {
        name: field.name,
        value: await names(party.going),
        inline: field.inline,
      };
    }

    if (field.name === "❓ Maybe") {
      return {
        name: field.name,
        value: await names(party.maybe),
        inline: field.inline,
      };
    }

    if (field.name === "⏳ Waitlist") {
      return {
        name: field.name,
        value: await names(party.waitlist),
        inline: field.inline,
      };
    }


if (field.name === "❌ Can't Go") {
  return {
    name: field.name,
    value: await names(party.declined),
    inline: field.inline,
  };
}

return {
  name: field.name,
  value: field.value,
  inline: field.inline,
};
    
  }));

  const updatedEmbed = {
    title: oldEmbed.title,
    description: oldEmbed.description,
    color: oldEmbed.color,
    fields: updatedFields,
    footer: oldEmbed.footer,
    timestamp: oldEmbed.timestamp,
    image: oldEmbed.image,
  };

  await interaction.update({
    embeds: [updatedEmbed],
    components: message.components,
  });

  try {
  fs.writeFileSync(
    RSVP_FILE,
    JSON.stringify(Object.fromEntries(client.partyRSVPs), null, 2)
  );
  console.log("Party RSVPs saved successfully");
} catch (error) {
  console.error("Error saving party RSVPs:", error);
}
  await interaction.followUp({
    content: responseMessage,
    ephemeral: true,
  });

  return;
}
  
// Verification form submission
if (
  interaction.isModalSubmit() &&
  interaction.customId === "lit_verify_submit"
) {
  await interaction.deferReply({ ephemeral: true });

  try {
    const gameName = interaction.fields
      .getTextInputValue("game_name")
      .trim();

    const gameTag = interaction.fields
      .getTextInputValue("game_tag")
      .trim();

    const nickname = `${gameName} | ${gameTag}`;

    if (nickname.length > 32) {
      await interaction.editReply(
        "❌ Your Game Name + Game Tag is too long. Please shorten it."
      );
      return;
    }

    await interaction.member.setNickname(nickname);

    const memberRole = interaction.guild.roles.cache.find(
      role => role.name === "LS Member"
    );

    if (!memberRole) {
      await interaction.editReply(
        '❌ I could not find the "LS Member" role.'
      );
      return;
    }

    await interaction.member.roles.add(memberRole);
const chatChannel = interaction.guild.channels.cache.get(
  process.env.CHAT_CHANNEL_ID
);

if (chatChannel) {
  await chatChannel.send({
    content: `➡️ Glad you're here, <@${interaction.user.id}>! 🔥`,
    components: [
      {
        type: 1,
        components: [
          {
            type: 2,
            custom_id: `lit_wave_${interaction.user.id}`,
            label: "Wave to say hi!",
            emoji: { name: "👋" },
            style: 1,
          },
        ],
      },
    ],
  });
}
    await interaction.editReply(
      `✅ Verified! Your server name is now **${nickname}** and you now have access to the member channels.`
    );
  } catch (error) {
    console.error("Verification error:", error);

    await interaction.editReply(
      "❌ I couldn't complete verification. Please contact an LS admin."
    );
  }

  return;
}});

client.on(Events.MessageReactionAdd, async (reaction, user) => {
  if (user.bot || reaction.emoji.name !== "🌎") return;

  try {
    if (reaction.partial) {
      await reaction.fetch();
    }

    const message = reaction.message;

    if (message.partial) {
      await message.fetch();
    }

    if (!message.content?.trim()) {
      await message.reply("🌎 I can only translate text messages!");
      return;
    }

    console.log("🌎 Translation requested:", message.content);
    const translateButton = new ActionRowBuilder().addComponents(
  new ButtonBuilder()
    .setCustomId(`translate_${message.id}`)
    .setLabel("Choose Language")
    .setEmoji("🌎")
    .setStyle(ButtonStyle.Primary)
);

await message.reply({
  content: "🌎 Want to translate this message? Tap below!",
  components: [translateButton],
});
  } catch (error) {
    console.error("Translation reaction error:", error);
  }
});

const music = require("./commands/music.js");
music.initializeMusic(client);

// LS Bot Babe - Member Departure Logs
client.on(Events.GuildMemberRemove, async (member) => {
  try {
    const channel = await member.guild.channels.fetch(
      "1545978708131709069"
    );

    if (!channel || !channel.isTextBased()) return;

    await channel.send({
      embeds: [{
        color: 0xFF69B4,
        title: "💔 Member Left LS",
        description: `👋 **${member.user.username}** has left the server.`,
        thumbnail: {
          url: member.user.displayAvatarURL()
        },
        fields: [
          {
            name: "🆔 User ID",
            value: member.id
          },
          {
            name: "👥 Members Remaining",
            value: `${member.guild.memberCount}`
          }
        ],
        timestamp: new Date().toISOString(),
        footer: {
          text: "LS Bot Babe • Member Departures"
        }
      }]
    });
  } catch (error) {
    console.error("Member departure log error:", error);
  }
});

// 🎮 LS BOT BABE GAME NIGHT
const games = require("./commands/games.js");

client.on(Events.MessageCreate, async (message) => {
  if (message.author.bot) return;
  if (message.channel.id !== "1565829843550085270") return;

  try {
    await games.handleMessage(message);
  } catch (error) {
    console.error("LS Game Night error:", error);
  }
});



client.login(token).catch((error) => {
  if (error?.code === "TokenInvalid" || /token/i.test(error?.message ?? "")) {
    console.error(
      "Discord rejected the token. Copy it again from the Developer Portal and update DISCORD_TOKEN."
    );
  } else {
    console.error("Login failed:", error);
  }
  process.exit(1);
});


