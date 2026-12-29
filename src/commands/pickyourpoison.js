
const {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle
} = require("discord.js");


const ROUNDS = [
  // 🌆 SUNDAY CITY EDITION
  {
    a: "Lose your favorite car in Sunday City",
    b: "Lose your entire wardrobe in Sunday City"
  },
  {
    a: "Be the richest person in the city with no friends",
    b: "Be broke but loved by everyone in the city"
  },
  {
    a: "Get caught flirting at an LS party",
    b: "Get exposed in the city group chat"
  },
  {
    a: "Have your Sunday City ex become your neighbor",
    b: "Have your Sunday City enemy become your roommate"
  },
  {
    a: "Wear the same outfit for an entire week",
    b: "Drive the ugliest car in the city for a month"
  },
  {
    a: "Accidentally crash your bestie's car",
    b: "Accidentally ruin your bestie's party"
  },
  {
    a: "Have unlimited city money but terrible outfits",
    b: "Have unlimited outfits but no city money"
  },
  {
    a: "Be famous in Sunday City for being messy",
    b: "Be completely unknown in Sunday City"
  },
  {
    a: "Have your ex show up to every city event",
    b: "Have your enemy invited to every LS party"
  },
  {
    a: "Lose access to your favorite city hangout",
    b: "Lose access to your favorite vehicle"
  },
  {
    a: "Get caught wearing a matching outfit with your enemy",
    b: "Get caught matching outfits with your ex"
  },
  {
    a: "Have the whole city know who your crush is",
    b: "Have your crush announce who they actually like"
  },
  {
    a: "Host a city party that nobody attends",
    b: "Attend a city party where nobody speaks to you"
  },
  {
    a: "Restart your Sunday City life from scratch",
    b: "Keep everything but never buy anything new"
  },
  {
    a: "Have the worst house but the best car",
    b: "Have the best house but the worst car"
  },

  // 💋 MESSY RELATIONSHIPS
  {
    a: "Find out your ex is dating your bestie",
    b: "Find out your bestie secretly likes your partner"
  },
  {
    a: "Let your partner read all your old DMs",
    b: "Let your bestie read all your private conversations"
  },
  {
    a: "Get caught stalking your ex",
    b: "Accidentally like your crush's oldest picture"
  },
  {
    a: "Date someone who flirts with everyone",
    b: "Date someone who gets jealous of everyone"
  },
  {
    a: "Be someone's secret relationship",
    b: "Be someone's public rebound"
  },
  {
    a: "Get dumped during an LS party",
    b: "Get rejected in the city group chat"
  },
  {
    a: "Have your ex beg for you back publicly",
    b: "Have your crush reject you privately"
  },
  {
    a: "Be caught on a date with your bestie's ex",
    b: "Catch your bestie on a date with yours"
  },
  {
    a: "Date someone rich who never has time for you",
    b: "Date someone broke who gives you all their attention"
  },
  {
    a: "Have your crush call you bestie",
    b: "Have your ex call you babe in front of your new partner"
  },

  // 👑 LS FAMILY DRAMA
  {
    a: "Let LS FAMILY read your last 10 DMs",
    b: "Let LS FAMILY see your last 10 screenshots"
  },
  {
    a: "Be the person everyone comes to for tea",
    b: "Be the person everyone has tea about"
  },
  {
    a: "Expose your own secret",
    b: "Let your messiest friend expose it for you"
  },
  {
    a: "Get caught talking about someone in voice chat",
    b: "Accidentally send a shady message to the person it's about"
  },
  {
    a: "Have to defend your bestie when they're wrong",
    b: "Tell your bestie they're wrong in front of everyone"
  },
  {
    a: "Attend an LS party with everyone you've blocked",
    b: "Attend an LS party with everyone who blocked you"
  },
  {
    a: "Have Bot Babe expose your most embarrassing moment",
    b: "Have LS FAMILY choose your nickname for a month"
  },
  {
    a: "Be banned from LS parties for a week",
    b: "Be responsible for hosting every LS party for a month"
  },
  {
    a: "Be caught lurking in every voice chat",
    b: "Be caught reading every old conversation"
  },
  {
    a: "Have your bestie tell everyone your business",
    b: "Have your enemy tell everyone the truth about you"
  },

  // 🍾 PARTY & LIFESTYLE
  {
    a: "Be overdressed at every party",
    b: "Be underdressed at every party"
  },
  {
    a: "Control the music but never dance",
    b: "Dance all night to music you hate"
  },
  {
    a: "Have the best outfit but nobody notices",
    b: "Have the worst outfit and everyone notices"
  },
  {
    a: "Throw the biggest party with no decorations",
    b: "Throw the prettiest party with only three guests"
  },
  {
    a: "Arrive two hours late looking amazing",
    b: "Arrive on time looking a complete mess"
  },
  {
    a: "Be stuck with your enemy at a party",
    b: "Be stuck with your awkward ex at a party"
  },
  {
    a: "Never attend another city party",
    b: "Never go shopping in the city again"
  },
  {
    a: "Have everyone copy your outfits",
    b: "Have everyone criticize your outfits"
  },

  // 😂 CHAOTIC & EMBARRASSING
  {
    a: "Accidentally unmute while talking trash",
    b: "Accidentally share your screen while stalking someone"
  },
  {
    a: "Have your camera roll leaked",
    b: "Have your search history leaked"
  },
  {
    a: "Always say exactly what you're thinking",
    b: "Never be able to explain yourself during drama"
  },
  {
    a: "Send a flirty message to the wrong person",
    b: "Send a shady screenshot to the person in it"
  },
  {
    a: "Have unlimited money but no fashion sense",
    b: "Have perfect fashion sense but always be broke"
  },
  {
    a: "Have everyone know when you're lying",
    b: "Always know when your friends are lying"
  },
  {
    a: "Let Bot Babe choose your Sunday City partner",
    b: "Let LS FAMILY choose your Sunday City outfits"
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
