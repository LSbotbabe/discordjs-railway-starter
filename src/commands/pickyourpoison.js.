
const {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle
} = require("discord.js");

const ROUNDS = [
  {
    a: "Let your ex read all your DMs",
    b: "Let your bestie expose all your secrets"
  },
  {
    a: "Get caught stalking your crush",
    b: "Accidentally send your crush a screenshot of their profile"
  },
  {
    a: "Be rich with a messy relationship",
    b: "Be broke with your soulmate"
  },
  {
    a: "Expose your search history",
    b: "Expose your private messages"
  },
  {
    a: "Date someone extremely jealous",
    b: "Date someone who never shows affection"
  },
  {
    a: "Get back with your toxic ex",
    b: "Stay single for five years"
  },
  {
    a: "Always know when someone is lying",
    b: "Never be able to tell a lie"
  },
  {
    a: "Have your biggest secret exposed",
    b: "Have your most embarrassing moment go viral"
  },
  {
    a: "Lose all your money in Sunday City",
    b: "Lose your entire wardrobe in Sunday City"
  },
  {
    a: "Accidentally flirt with your bestie's crush",
    b: "Catch your bestie flirting with yours"
  },
  {
    a: "Give up Discord for a month",
    b: "Give up shopping for a month"
  },
  {
    a: "Be famous and constantly involved in drama",
    b: "Be unknown and live peacefully"
  },
  {
    a: "Have everyone hear your thoughts",
    b: "Have everyone see your camera roll"
  },
  {
    a: "Be left on read by your crush",
    b: "Get rejected in front of your friends"
  },
  {
    a: "Attend a party with all your exes",
    b: "Attend a party with everyone you've blocked"
  }
];

async function play(channel, game, isActive) {
  const rounds = [...ROUNDS];

  for (let i = rounds.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [rounds[i], rounds[j]] = [rounds[j], rounds[i]];
  }

  const selected = rounds.slice(0, 5);

  for (let i = 0; i < selected.length; i++) {
    if (!isActive()) return;

    const round = selected[i];
    const votes = new Map();

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId(`poison_a_${game.startedAt}_${i}`)
        .setLabel("🅰️ Pick A")
        .setStyle(ButtonStyle.Primary),

      new ButtonBuilder()
        .setCustomId(`poison_b_${game.startedAt}_${i}`)
        .setLabel("🅱️ Pick B")
        .setStyle(ButtonStyle.Danger)
    );

    const message = await channel.send({
      content:
        `😈 **LS PICK YOUR POISON — ROUND ${i + 1}/5** 💋\n\n` +
        `Alright LS FAMILY, which poison are you picking?! 👀\n\n` +
        `🅰️ **${round.a}**\n\n` +
        `🅱️ **${round.b}**\n\n` +
        `⏳ You have 60 seconds to choose!\n` +
        `🤫 Votes stay secret until the results!`,
      components: [row]
    });

    const collector = message.createMessageComponentCollector({
      time: 60000
    });

    collector.on("collect", async interaction => {
      try {
        if (!isActive()) {
          return interaction.reply({
            content: "💔 This game has ended!",
            ephemeral: true
          });
        }

        if (!game.players.includes(interaction.user.id)) {
          return interaction.reply({
            content: "💔 You didn't join this game, babe!",
            ephemeral: true
          });
        }

        if (votes.has(interaction.user.id)) {
          return interaction.reply({
            content: "💋 You already picked your poison!",
            ephemeral: true
          });
        }

        const choice = interaction.customId.startsWith("poison_a_")
          ? "A"
          : "B";

        votes.set(interaction.user.id, choice);

        await interaction.reply({
          content: `😈 You picked ${choice}! Your vote is locked in, babe! 💋`,
          ephemeral: true
        });

        if (votes.size === game.players.length) {
          collector.stop("everyone_voted");
        }
      } catch (error) {
        console.error("Poison vote error:", error);
      }
    });

    await new Promise(resolve =>
      collector.once("end", resolve)
    );

    await message.edit({ components: [] }).catch(() => {});

    if (!isActive()) return;

    const a = [...votes.values()].filter(v => v === "A").length;
    const b = [...votes.values()].filter(v => v === "B").length;

    const total = a + b;
    const percentA = total ? Math.round(a / total * 100) : 0;
    const percentB = total ? 100 - percentA : 0;

    const result =
      total === 0
        ? "😭 Nobody voted this round!"
        : a > b
        ? "😈 The LS FAMILY chose Poison A!"
        : b > a
        ? "😈 The LS FAMILY chose Poison B!"
        : "👀 It's a TIE! Y'all are divided!";

    await channel.send(
      `💋 **THE RESULTS ARE IN!** 🔥\n\n` +
      `🅰️ **${round.a}**\n` +
      `${a} vote(s) — ${percentA}%\n\n` +
      `🅱️ **${round.b}**\n` +
      `${b} vote(s) — ${percentB}%\n\n` +
      `${result}`
    );

    if (i < selected.length - 1) {
      await new Promise(resolve =>
        setTimeout(resolve, 5000)
      );
    }
  }

  if (!isActive()) return;

  await channel.send(
    `😈💋 **LS PICK YOUR POISON IS OFFICIALLY OVER!**\n\n` +
    `Y'all are MESSYYYY and I love it! 😂🔥\n\n` +
    `Thank you for playing with your favorite Bot Babe!\n` +
    `Stay cute, stay spicy, and stay LIT, LS FAMILY! 💋`
  );
}

module.exports = { play };
