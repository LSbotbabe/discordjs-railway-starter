const ROUNDS = [
  {
    question: "Name something people do when they're pretending to be rich.",
    answers: [
      ["Designer clothes", "designer", "designer brands"],
      ["Rent luxury cars", "rent a car", "rented cars"],
      ["Flash money", "show money", "flex cash"],
      ["Fake vacations", "fake trips"],
      ["Brag about money", "flex", "bragging"]
    ]
  },
  {
    question: "Name something people do when they're being petty.",
    answers: [
      ["Block someone", "block", "blocking"],
      ["Leave on read", "ignore messages", "ignore"],
      ["Post shady quotes", "subtweet", "throw shade"],
      ["Unfollow someone", "unfollow"],
      ["Bring up old drama", "old drama", "bring up the past"]
    ]
  },
  {
    question: "Name an excuse someone uses when they're late.",
    answers: [
      ["Traffic", "stuck in traffic"],
      ["Overslept", "slept in"],
      ["Car trouble", "car problems"],
      ["Lost track of time", "forgot the time"],
      ["Getting ready", "doing makeup"]
    ]
  },
  {
    question: "Name something that instantly kills the party vibe.",
    answers: [
      ["Drama", "arguments", "fighting"],
      ["Bad music", "terrible music"],
      ["Nobody dancing", "no dancing"],
      ["Someone complaining", "complaining"],
      ["Running out of food", "no food"]
    ]
  },
  {
    question: "Name something people secretly do on Discord.",
    answers: [
      ["Read old messages", "scroll old messages"],
      ["Check profiles", "look at profiles"],
      ["Lurk", "lurking"],
      ["Take screenshots", "screenshots"],
      ["Mute people", "mute"]
    ]
  },
  {
    question: "Name something you'd expect to see at a chaotic Sunday City party.",
    answers: [
      ["Dancing", "dance"],
      ["Crazy outfits", "outfits", "fashion"],
      ["Drama", "arguments"],
      ["Luxury cars", "cars"],
      ["People flirting", "flirting"]
    ]
  },
  {
    question: "Name something people do when they have a crush.",
    answers: [
      ["Flirt", "flirting"],
      ["Check their profile", "check social media"],
      ["Text constantly", "texting"],
      ["Get nervous", "act nervous"],
      ["Tell their friends", "tell friends"]
    ]
  },
  {
    question: "Name something people spend way too much money on.",
    answers: [
      ["Clothes", "fashion"],
      ["Food", "takeout", "delivery"],
      ["Games", "gaming", "video games"],
      ["Shoes", "sneakers"],
      ["Coffee", "starbucks"]
    ]
  },
  {
    question: "Name something people say right before starting drama.",
    answers: [
      ["No offense", "not to offend"],
      ["I'm just saying", "just saying"],
      ["Don't tell anyone", "dont tell anyone"],
      ["I heard something", "i heard"],
      ["Let's be honest", "be honest"]
    ]
  },
  {
    question: "Name a reason someone might suddenly leave voice chat.",
    answers: [
      ["Drama", "argument"],
      ["Phone call", "telephone"],
      ["Internet problems", "bad wifi", "lag"],
      ["Going to sleep", "sleep", "tired"],
      ["Background noise", "noise"]
    ]
  }
];

function normalize(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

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
    const discovered = new Set();
    const scoredPlayers = new Set();
    const attempts = new Map();

    await channel.send(
      `🔥 **LS CROWD MATCH — ROUND ${i + 1}/5**\n\n` +
      `👀 **${round.question}**\n\n` +
      `1. ❔\n2. ❔\n3. ❔\n4. ❔\n5. ❔\n\n` +
      `⏳ You have 60 seconds!\n` +
      `💋 Type your guess in the chat!`
    );

    const collector = channel.createMessageCollector({
      filter: message =>
        isActive() &&
        !message.author.bot &&
        game.players.includes(message.author.id),
      time: 60000
    });

    collector.on("collect", message => {
      const userId = message.author.id;

      if (scoredPlayers.has(userId)) return;

      const count = attempts.get(userId) || 0;
      if (count >= 3) return;

      attempts.set(userId, count + 1);

      const guess = normalize(message.content);

      const answerIndex = round.answers.findIndex(
        group => group.some(answer =>
          normalize(answer) === guess
        )
      );

      if (answerIndex === -1) return;

      const bonus = discovered.has(answerIndex) ? 0 : 1;
      const points = 2 + bonus;

      discovered.add(answerIndex);
      scoredPlayers.add(userId);

      game.scores[userId] =
        (game.scores[userId] || 0) + points;

      message.react("🔥").catch(() => {});

      if (scoredPlayers.size === game.players.length) {
        collector.stop("everyone_scored");
      }
    });

    await new Promise(resolve =>
      collector.once("end", resolve)
    );

    if (!isActive()) return;

    await channel.send(
      `💋 **TIME'S UP, BABES!**\n\n` +
      `🔥 **THE ANSWERS:**\n` +
      round.answers.map((group, index) =>
        `${index + 1}. ${group[0]}`
      ).join("\n")
    );

    if (i < selected.length - 1) {
      await new Promise(resolve =>
        setTimeout(resolve, 5000)
      );
    }
  }

  if (!isActive()) return;

  const rankings = Object.entries(game.scores)
    .sort((a, b) => b[1] - a[1]);

  if (!rankings.length) {
    await channel.send(
      "😭 Nobody matched an answer?! LS FAMILY, we need a rematch! 💋"
    );
    return;
  }

  const topScore = rankings[0][1];

  const winners = rankings
    .filter(([, score]) => score === topScore)
    .map(([id]) => `<@${id}>`);

  await channel.send({
    content:
      `🏆 **LS CROWD MATCH RESULTS** 🏆\n\n` +
      rankings.slice(0, 10).map(([id, score], index) =>
        `${index + 1}. <@${id}> — ${score} points`
      ).join("\n") +
      `\n\n👑 **WINNER${winners.length > 1 ? "S" : ""}:**\n` +
      winners.join(", ").slice(0, 800) +
      `\n\n💋 Congratulations, babes! Stay LIT! 🔥`,
    allowedMentions: { parse: [] }
  });
}

module.exports = { play };
