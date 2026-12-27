const SUITS = [
  { id: 'spades', symbol: '♠', order: 0 },
  { id: 'clubs', symbol: '♣', order: 1 },
  { id: 'diamonds', symbol: '♦', order: 2 },
  { id: 'hearts', symbol: '♥', order: 3 }
];
const RANKS = [
  ['3', 3, 3], ['4', 4, 4], ['5', 5, 5], ['6', 6, 6], ['7', 7, 7],
  ['8', 8, 8], ['9', 9, 9], ['10', 10, 10], ['J', 11, 10], ['Q', 12, 10],
  ['K', 13, 10], ['A', 14, 11], ['2', 15, 2]
];
const MODES = new Set(['tlmn', 'tlmb', 'samloc', 'phom', 'maubinh', 'lieng', 'xidach', 'xito']);

function createDeck(random = Math.random) {
  const deck = [];
  for (const [rank, val, bjVal] of RANKS) {
    for (const suit of SUITS) {
      deck.push({
        id: `${rank}_${suit.id}`,
        rank,
        val,
        pokerVal: rank === '2' ? 2 : val,
        bjVal,
        baCayVal: rank === 'A' ? 1 : rank === '2' ? 2 : Math.min(val, 10),
        suit: suit.id,
        symbol: suit.symbol,
        suitOrder: suit.order
      });
    }
  }
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function sortTL(cards) {
  return [...cards].sort((a, b) => a.val - b.val || a.suitOrder - b.suitOrder);
}

function analyzeCombo(cards, sam) {
  const sorted = sortTL(cards);
  const size = sorted.length;
  if (!size) return null;
  const high = sorted[size - 1];
  if (size === 1) return { type: 'single', len: 1, high: high.val, highSuit: high.suitOrder, cards: sorted, label: `Lẻ ${high.rank}${high.symbol}` };
  if (size === 2 && sorted[0].val === high.val) return { type: 'pair', len: 2, high: high.val, highSuit: high.suitOrder, cards: sorted, label: `Đôi ${high.rank}` };
  if (size === 3 && sorted[0].val === high.val) return { type: 'triple', len: 3, high: high.val, highSuit: high.suitOrder, cards: sorted, label: `Sám ${high.rank}` };
  if (size === 4 && sorted[0].val === high.val) return { type: 'quad', len: 4, high: high.val, highSuit: high.suitOrder, cards: sorted, label: `Tứ Quý ${high.rank}` };
  if (size >= 3 && sorted.every((card) => card.val < 15) && sorted.every((card, index) => !index || card.val === sorted[index - 1].val + 1)) {
    return { type: 'straight', len: size, high: high.val, highSuit: high.suitOrder, cards: sorted, label: `Sảnh ${size} lá` };
  }
  if (!sam && size >= 6 && size % 2 === 0 && sorted.every((card) => card.val < 15)) {
    const pairs = sorted.every((card, index) =>
      index % 2 === 1 ? card.val === sorted[index - 1].val : !index || card.val === sorted[index - 2].val + 1
    );
    if (pairs) return { type: 'consec_pairs', len: size / 2, high: high.val, highSuit: high.suitOrder, cards: sorted, label: `${size / 2} Đôi Thông` };
  }
  return null;
}

function canBeat(next, previous, mode) {
  if (!next) return false;
  if (!previous) return true;
  if (previous.type === 'single' && previous.high === 15 && (next.type === 'quad' || (next.type === 'consec_pairs' && next.len >= 3))) return true;
  if (previous.type === 'pair' && previous.high === 15 && (next.type === 'quad' || (next.type === 'consec_pairs' && next.len >= 4))) return true;
  if (next.type !== previous.type || next.len !== previous.len) return false;
  if (mode === 'tlmb') {
    if (next.type === 'single' && next.cards[0].suit !== previous.cards[0].suit) return false;
    if (next.type === 'pair') {
      const color = (card) => card.suit === 'hearts' || card.suit === 'diamonds' ? 'red' : 'black';
      if (color(next.cards[0]) !== color(previous.cards[0])) return false;
    }
    if (next.type === 'straight' && !next.cards.every((card) => card.suit === previous.cards[0].suit)) return false;
    return next.high > previous.high;
  }
  return mode === 'samloc' ? next.high > previous.high : next.high > previous.high || (next.high === previous.high && next.highSuit > previous.highSuit);
}

function evaluateBlackjack(cards) {
  let total = 0;
  let aces = 0;
  for (const card of cards) {
    if (card.rank === 'A') {
      aces += 1;
      total += 11;
    } else {
      total += card.bjVal;
    }
  }
  while (total > 21 && aces) {
    total -= 10;
    aces -= 1;
  }
  return { total, rank: cards.length === 2 && total === 21 ? 95 : total > 21 ? -1 : total, busted: total > 21 };
}

function evaluateThree(cards, subMode) {
  if (subMode === 'bacay') {
    const points = cards.reduce((sum, card) => sum + card.baCayVal, 0) % 10 || 10;
    return { score: points * 100 + Math.max(...cards.map((card) => card.pokerVal)), label: `${points} nút` };
  }
  const values = cards.map((card) => card.pokerVal).sort((a, b) => a - b);
  const trips = values[0] === values[2];
  const straight = values[1] === values[0] + 1 && values[2] === values[1] + 1;
  const faces = cards.every((card) => ['J', 'Q', 'K'].includes(card.rank));
  if (trips) return { score: 4000 + values[2] * 20, label: `Sáp ${cards[0].rank}` };
  if (straight || values.join(',') === '2,3,14') return { score: 3000 + values[2] * 20, label: 'Liêng' };
  if (faces) return { score: 2000 + values[2] * 20, label: 'Ảnh' };
  const points = cards.reduce((sum, card) => sum + (card.pokerVal >= 10 && card.pokerVal <= 13 ? 0 : card.pokerVal === 14 ? 1 : card.pokerVal), 0) % 10;
  return { score: points * 100 + values[2], label: `${points} nút` };
}

function evaluatePoker(cards) {
  const values = cards.map((card) => card.pokerVal).sort((a, b) => b - a);
  const counts = new Map();
  for (const value of values) counts.set(value, (counts.get(value) || 0) + 1);
  const groups = [...counts].map(([value, count]) => ({ value, count })).sort((a, b) => b.count - a.count || b.value - a.value);
  const flush = cards.length >= 5 && cards.every((card) => card.suit === cards[0].suit);
  const unique = [...new Set(values)];
  const straight = cards.length >= 5 && unique.length === 5 && (unique[0] - unique[4] === 4 || unique.join(',') === '14,5,4,3,2');
  let rank = 0;
  if (straight && flush) rank = 8;
  else if (groups[0]?.count === 4) rank = 7;
  else if (groups[0]?.count === 3 && groups[1]?.count === 2) rank = 6;
  else if (flush) rank = 5;
  else if (straight) rank = 4;
  else if (groups[0]?.count === 3) rank = 3;
  else if (groups[0]?.count === 2 && groups[1]?.count === 2) rank = 2;
  else if (groups[0]?.count === 2) rank = 1;
  const tie = groups.reduce((score, group, index) => score + group.value * Math.pow(20, 4 - index), 0);
  return { score: rank * 1e8 + tie, rank };
}

function evaluatePhom(cards) {
  const used = new Set();
  const byValue = new Map();
  cards.forEach((card) => {
    const group = byValue.get(card.pokerVal) || [];
    group.push(card);
    byValue.set(card.pokerVal, group);
  });
  for (const group of byValue.values()) if (group.length >= 3) group.forEach((card) => used.add(card.id));
  for (const suit of SUITS) {
    const sorted = cards.filter((card) => card.suit === suit.id && !used.has(card.id)).sort((a, b) => a.pokerVal - b.pokerVal);
    let run = [];
    const markRun = () => {
      if (run.length >= 3) run.forEach((card) => used.add(card.id));
    };
    for (const card of sorted) {
      if (!run.length || card.pokerVal === run[run.length - 1].pokerVal + 1) run.push(card);
      else {
        markRun();
        run = [card];
      }
    }
    markRun();
  }
  const deadwood = cards.filter((card) => !used.has(card.id));
  const score = deadwood.reduce((sum, card) => sum + (card.rank === 'A' ? 1 : card.pokerVal), 0);
  return { score, clean: deadwood.length === 0 };
}

function createOnlineCardGame(players, mode, stake, liengSub = 'lieng', random = Math.random) {
  if (!MODES.has(mode)) throw new Error('Thể loại bài Online không hợp lệ.');
  if (!Array.isArray(players) || players.length !== 2) throw new Error('Bàn Online cần đúng 2 người chơi để bắt đầu ván.');
  const deck = createDeck(random);
  const hands = Object.fromEntries(players.map((player) => [player.id, []]));
  let cursor = 0;
  let drawCount = 13;
  if (mode === 'samloc') drawCount = 10;
  if (mode === 'phom') drawCount = 10;
  if (mode === 'maubinh') drawCount = 13;
  if (mode === 'lieng') drawCount = 3;
  if (mode === 'xidach') drawCount = 2;
  if (mode === 'xito') drawCount = 5;
  for (let cardIndex = 0; cardIndex < drawCount; cardIndex += 1) {
    for (const player of players) hands[player.id].push(deck[cursor++]);
  }
  const starterIndex = Math.floor(random() * players.length);
  const game = {
    mode,
    subMode: liengSub === 'bacay' ? 'bacay' : 'lieng',
    stake: Math.max(0, Math.round(Number(stake) || 0)),
    playerIds: players.map((player) => player.id),
    hands,
    deck: deck.slice(cursor),
    currentPlayerId: players[starterIndex].id,
    lastPlayerId: players[starterIndex].id,
    status: 'playing',
    winnerId: null,
    result: null,
    lastLog: '🃏 Đã chia bài. Bắt đầu ván Online với đạo hữu thật!',
    tableCards: [],
    tableCombo: null,
    passes: 0,
    samDeclaredBy: null,
    phomDiscard: [],
    phomTurns: 0,
    drawn: false,
    stood: {},
    acted: [],
    round: 1,
    currentBet: 0,
    pot: Math.max(0, Math.round(Number(stake) || 0)) * 2,
    contributions: Object.fromEntries(players.map((player) => [player.id, Math.max(0, Math.round(Number(stake) || 0))])),
    submittedOrders: {},
    updatedAt: Date.now()
  };
  if (mode === 'xidach') {
    game.stood = Object.fromEntries(game.playerIds.map((id) => [id, false]));
  }
  return game;
}

function finishGame(game, winnerId, text, draw = false) {
  game.status = 'ended';
  game.winnerId = draw ? null : winnerId;
  game.result = { winnerId: game.winnerId, draw, text };
  game.lastLog = text;
  game.updatedAt = Date.now();
}

function advancePhomTurn(game, playerId, discardId) {
  const hand = game.hands[playerId];
  const discardIndex = hand.findIndex((card) => card.id === discardId);
  if (discardIndex < 0) throw new Error('Lá bài đánh ra không nằm trong tay bạn.');
  const [discarded] = hand.splice(discardIndex, 1);
  game.phomDiscard.push(discarded);
  game.drawn = false;
  game.phomTurns += 1;
  if (evaluatePhom(hand).clean) {
    finishGame(game, playerId, '🌟 Ù tròn Phỏm! Người chơi thắng ván.');
    return;
  }
  if (game.phomTurns >= 8 || game.deck.length === 0) {
    const scores = game.playerIds.map((id) => ({ id, score: evaluatePhom(game.hands[id]).score }));
    scores.sort((a, b) => a.score - b.score);
    finishGame(game, scores[0].id, `Hạ Phỏm: ${scores[0].score} điểm rác so với ${scores[1].score}.`, scores[0].score === scores[1].score);
    return;
  }
  game.lastLog = `Đánh ra ${discarded.rank}${discarded.symbol}. Đến lượt đối thủ.`;
  game.currentPlayerId = game.playerIds.find((id) => id !== playerId);
  game.updatedAt = Date.now();
}

function applyOnlineCardAction(game, userId, action = {}) {
  if (!game || !game.playerIds.includes(userId)) throw new Error('Bạn không thuộc ván bài này.');
  if (game.status !== 'playing') throw new Error('Ván bài đã kết thúc.');
  if (game.currentPlayerId !== userId && game.mode !== 'maubinh') throw new Error('Chưa đến lượt của bạn.');
  const hand = game.hands[userId];
  const opponentId = game.playerIds.find((id) => id !== userId);

  if (['tlmn', 'tlmb', 'samloc'].includes(game.mode)) {
    if (action.type === 'sam') {
      if (game.mode !== 'samloc' || game.samDeclaredBy || hand.length !== 10 || game.tableCombo) throw new Error('Không thể báo Sâm lúc này.');
      game.samDeclaredBy = userId;
      game.lastLog = '⚡ Người chơi đã báo Sâm!';
    } else if (action.type === 'pass') {
      if (!game.tableCombo || game.lastPlayerId === userId) throw new Error('Không thể bỏ lượt khi đang mở vòng.');
      game.passes += 1;
      if (game.passes >= 1) {
        game.currentPlayerId = game.lastPlayerId;
        game.tableCards = [];
        game.tableCombo = null;
        game.passes = 0;
        game.lastLog = 'Đối thủ bỏ lượt. Người đánh gần nhất mở vòng mới.';
      }
    } else if (action.type === 'play') {
      const cardIds = Array.isArray(action.cardIds) ? [...new Set(action.cardIds)] : [];
      if (!cardIds.length || cardIds.some((id) => !hand.some((card) => card.id === id))) throw new Error('Bộ bài chọn không hợp lệ.');
      const cards = hand.filter((card) => cardIds.includes(card.id));
      const combo = analyzeCombo(cards, game.mode === 'samloc');
      if (!canBeat(combo, game.tableCombo, game.mode)) throw new Error('Bộ bài không hợp lệ hoặc không đủ mạnh để chặn.');
      game.hands[userId] = hand.filter((card) => !cardIds.includes(card.id));
      game.tableCards = combo.cards;
      game.tableCombo = combo;
      game.lastPlayerId = userId;
      game.passes = 0;
      if (game.hands[userId].length === 0) {
        const reward = game.mode === 'samloc' && game.samDeclaredBy === userId ? 3 : 1;
        finishGame(game, userId, `🏆 ${game.mode === 'samloc' && reward === 3 ? 'Báo Sâm thành công' : 'Người chơi về nhất'}!`);
        game.result.multiplier = reward;
      } else {
        game.currentPlayerId = opponentId;
        game.lastLog = `${combo.label} — còn ${game.hands[userId].length} lá. Đến lượt đối thủ.`;
      }
    } else {
      throw new Error('Thao tác Tiến Lên không hợp lệ.');
    }
  } else if (game.mode === 'phom') {
    if (action.type === 'draw') {
      if (game.drawn || !game.deck.length) throw new Error('Không thể bốc nọc lúc này.');
      game.hands[userId].push(game.deck.shift());
      game.drawn = true;
      game.lastLog = 'Đã bốc một lá từ nọc. Hãy đánh ra một lá.';
    } else if (action.type === 'eat') {
      if (game.drawn || !game.phomDiscard.length) throw new Error('Không có lá rác để ăn.');
      game.hands[userId].push(game.phomDiscard.pop());
      game.drawn = true;
      game.lastLog = 'Đã ăn lá rác trên cùng. Hãy đánh ra một lá.';
    } else if (action.type === 'discard') {
      if (!game.drawn) throw new Error('Hãy bốc nọc hoặc ăn bài trước.');
      advancePhomTurn(game, userId, action.cardId);
    } else {
      throw new Error('Thao tác Phỏm không hợp lệ.');
    }
  } else if (game.mode === 'maubinh') {
    if (action.type !== 'arrange') throw new Error('Thao tác Mậu Binh không hợp lệ.');
    const order = Array.isArray(action.cardIds) ? action.cardIds : [];
    if (order.length !== 13 || new Set(order).size !== 13 || order.some((id) => !hand.some((card) => card.id === id))) {
      throw new Error('Cần sắp xếp đủ 13 lá bài của bạn.');
    }
    game.submittedOrders[userId] = order;
    if (game.playerIds.every((id) => game.submittedOrders[id])) {
      const scores = game.playerIds.map((id) => {
        const ordered = game.submittedOrders[id].map((cardId) => game.hands[id].find((card) => card.id === cardId));
        const rows = [ordered.slice(0, 5), ordered.slice(5, 10), ordered.slice(10, 13)].map(evaluatePoker);
        const foul = rows[0].score < rows[1].score || rows[1].score < rows[2].score;
        return { id, rows, foul, wins: 0 };
      });
      if (scores[0].foul !== scores[1].foul) finishGame(game, scores.find((score) => !score.foul).id, `So bài 3 chi. ${scores.find((score) => score.foul)?.id === userId ? 'Bạn binh lủng.' : 'Đối thủ binh lủng.'}`);
      else if (scores[0].foul) finishGame(game, null, 'Cả hai cùng binh lủng — hòa.', true);
      else {
        for (let i = 0; i < 3; i += 1) if (scores[0].rows[i].score !== scores[1].rows[i].score) scores[scores[0].rows[i].score > scores[1].rows[i].score ? 0 : 1].wins += 1;
        finishGame(game, scores[0].wins === scores[1].wins ? null : scores[0].wins > scores[1].wins ? scores[0].id : scores[1].id, `So bài 3 chi: ${scores[0].wins} - ${scores[1].wins}.`, scores[0].wins === scores[1].wins);
      }
      game.publicHandOrder = game.submittedOrders;
    } else {
      game.lastLog = 'Đã nộp bài. Đang chờ đối thủ xếp bài.';
      game.updatedAt = Date.now();
    }
  } else if (game.mode === 'lieng') {
    if (!['call', 'raise', 'fold'].includes(action.type)) throw new Error('Nước Liêng không hợp lệ.');
    if (action.type === 'fold') {
      finishGame(game, opponentId, 'Đối thủ úp bỏ. Bạn thắng ván Liêng.');
    } else if (game.acted.includes(opponentId) && action.type !== 'raise') {
      const scores = game.playerIds.map((id) => ({ id, ...evaluateThree(game.hands[id], game.subMode) }));
      finishGame(game, scores[0].score === scores[1].score ? null : scores[0].score > scores[1].score ? scores[0].id : scores[1].id, `Lật bài: ${scores[0].label} vs ${scores[1].label}.`, scores[0].score === scores[1].score);
      game.revealHands = true;
    } else {
      game.acted = [...new Set([...game.acted, userId])];
      game.currentPlayerId = opponentId;
      game.lastLog = action.type === 'raise' ? 'Có người tố. Đến lượt đối thủ theo hoặc úp bỏ.' : 'Đã theo. Đang chờ đối thủ.';
      game.updatedAt = Date.now();
    }
  } else if (game.mode === 'xidach') {
    if (action.type === 'hit') {
      if (game.stood[userId] || !game.deck.length) throw new Error('Không thể rút bài lúc này.');
      game.hands[userId].push(game.deck.shift());
      const score = evaluateBlackjack(game.hands[userId]);
      if (score.busted) {
        finishGame(game, opponentId, `Người chơi quắc ${score.total} điểm. Đối thủ thắng.`);
        game.revealHands = true;
      } else if (game.hands[userId].length >= 5) {
        game.stood[userId] = true;
        game.currentPlayerId = opponentId;
        game.lastLog = 'Ngũ Linh! Đối thủ đến lượt.';
      } else {
        game.currentPlayerId = opponentId;
        game.lastLog = `Đã rút bài, có ${score.total} điểm. Đến lượt đối thủ.`;
      }
    } else if (action.type === 'stand') {
      game.stood[userId] = true;
      if (game.stood[opponentId]) {
        const a = evaluateBlackjack(game.hands[userId]);
        const b = evaluateBlackjack(game.hands[opponentId]);
        finishGame(game, a.rank === b.rank ? null : a.rank > b.rank ? userId : opponentId, `So điểm Xì Dách: ${a.total} - ${b.total}.`, a.rank === b.rank);
        game.revealHands = true;
      } else {
        game.currentPlayerId = opponentId;
        game.lastLog = 'Bạn đã dằn bài. Đối thủ đang chơi.';
      }
      game.updatedAt = Date.now();
    } else {
      throw new Error('Thao tác Xì Dách không hợp lệ.');
    }
  } else if (game.mode === 'xito') {
    if (!['call', 'raise', 'allin', 'fold'].includes(action.type)) throw new Error('Nước Xì Tố không hợp lệ.');
    if (action.type === 'fold') {
      finishGame(game, opponentId, 'Đối thủ úp bỏ. Bạn thắng Xì Tố.');
      game.revealHands = true;
    } else if (action.type === 'allin' || (game.round >= 3 && game.acted.includes(userId))) {
      const scores = game.playerIds.map((id) => ({ id, ...evaluatePoker(game.hands[id]) }));
      finishGame(game, scores[0].score === scores[1].score ? null : scores[0].score > scores[1].score ? scores[0].id : scores[1].id, 'Showdown Xì Tố.', scores[0].score === scores[1].score);
      game.revealHands = true;
    } else {
      game.acted = [...new Set([...game.acted, userId])];
      if (game.acted.includes(opponentId)) {
        if (game.round >= 3 || action.type === 'allin') {
          const scores = game.playerIds.map((id) => ({ id, ...evaluatePoker(game.hands[id]) }));
          finishGame(game, scores[0].score === scores[1].score ? null : scores[0].score > scores[1].score ? scores[0].id : scores[1].id, 'Showdown Xì Tố.', scores[0].score === scores[1].score);
          game.revealHands = true;
        } else {
          game.round += 1;
          game.acted = [];
          game.currentPlayerId = game.playerIds[0];
          game.lastLog = `Bắt đầu vòng tố ${game.round}/3.`;
          game.updatedAt = Date.now();
        }
      } else {
        game.currentPlayerId = opponentId;
        game.lastLog = action.type === 'raise' ? 'Có người tố. Đến lượt đối thủ.' : 'Đã theo. Đang chờ đối thủ.';
        game.updatedAt = Date.now();
      }
    }
  }

  return game;
}

function projectOnlineCardGame(game, userId) {
  if (!game || !game.playerIds.includes(userId)) return null;
  const opponentId = game.playerIds.find((id) => id !== userId);
  const hiddenOpponent = game.status === 'playing' && !game.revealHands;
  const roundVisible = game.mode === 'xito' ? Math.min(game.round + 1, 5) : 0;
  const arrangedOpponent = game.mode === 'maubinh' && game.submittedOrders[opponentId]
    ? game.submittedOrders[opponentId].map((id) => game.hands[opponentId].find((card) => card.id === id))
    : game.hands[opponentId];
  const ownCards = game.mode === 'maubinh' && game.submittedOrders[userId]
    ? game.submittedOrders[userId].map((id) => game.hands[userId].find((card) => card.id === id))
    : game.hands[userId];
  const opponentCards = hiddenOpponent
    ? game.hands[opponentId].filter((_card, index) => game.mode === 'xito' && index < roundVisible)
    : arrangedOpponent;
  return {
    mode: game.mode,
    subMode: game.subMode,
    stake: game.stake,
    playerIds: game.playerIds,
    currentPlayerId: game.currentPlayerId,
    status: game.status,
    winnerId: game.winnerId,
    result: game.result,
    lastLog: game.lastLog,
    tableCards: game.tableCards,
    tableCombo: game.tableCombo ? { ...game.tableCombo, cards: game.tableCards } : null,
    passes: game.passes,
    samDeclaredBy: game.samDeclaredBy,
    phomDiscard: game.phomDiscard,
    phomTurns: game.phomTurns,
    drawn: game.drawn,
    stood: game.stood,
    round: game.round,
    pot: game.pot,
    deckCount: game.deck.length,
    ownHand: ownCards,
    opponentHand: opponentCards,
    opponentCardCount: game.hands[opponentId].length,
    opponentRevealed: !hiddenOpponent,
    isMyTurn: game.currentPlayerId === userId,
    hasArranged: Boolean(game.submittedOrders[userId]),
    opponentHasArranged: Boolean(game.submittedOrders[opponentId]),
    updatedAt: game.updatedAt
  };
}

module.exports = {
  MODES,
  createOnlineCardGame,
  applyOnlineCardAction,
  projectOnlineCardGame
};
