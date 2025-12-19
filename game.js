/***************
 * カード定義
 ***************/
const cardDB = {
  sanctuary_mitamagahara: {
    name: "御霊ヶ原",
    type: "sanctuary",
    abilities: [{
      oncePerTurn: true,
      cost: 0,
      effect(state, p) {
        state.players[p].aura += 1;
      }
    }]
  },

  sanctuary_wolf: {
    name: "狼の聖域",
    type: "sanctuary",
    abilities: [
      {
        oncePerTurn: true,
        cost: 0,
        effect(state, p) {
          state.players[p].aura += 1;
        }
      },
      {
        cost: 2,
        effect(state, p, self) {
          exileCard(state.players[p].field.sanctuaries, self, state.players[p]);
          state.players[p].hand.push(createCard("follower_inugami"));
        }
      }
    ]
  },

  follower_inugami: {
    name: "犬神",
    type: "follower",
    cost: 2,
    atk: 3,
    hp: 3,
    skill(state, p) {
      state.players[p ^ 1].hp -= 3;
    }
  },

  follower_puppy: {
    name: "子犬の幽霊",
    type: "follower",
    cost: 1,
    atk: 1,
    hp: 1,
    skill(state, p) {
      state.players[p ^ 1].hp -= 1;
    },
    transformCost: 2
  },

  spell_fang: {
    name: "呪牙",
    type: "spell",
    cost: 1,
    effect(state, p) {
      const enemy = state.players[p ^ 1];
      if (enemy.field.followers[0]) {
        enemy.field.followers[0].hp -= 2;
        if (enemy.field.followers[0].hp <= 0) {
          enemy.exile.push(enemy.field.followers.shift());
        }
      }
    }
  }
};

/***************
 * ゲーム状態
 ***************/
const state = {
  currentPlayer: 0,
  players: [
    createPlayer(),
    createPlayer()
  ]
};

function createPlayer() {
  return {
    hp: 10,
    aura: 0,
    hand: [],
    deck: [],
    field: { sanctuaries: [], followers: [] },
    exile: [],
    playedSanctuary: false
  };
}

function createCard(id) {
  return { id, ...JSON.parse(JSON.stringify(cardDB[id])), used: false };
}

/***************
 * 初期化
 ***************/
function init() {
  const deck = [
    "sanctuary_mitamagahara",
    "sanctuary_wolf",
    "follower_puppy",
    "spell_fang"
  ];

  state.players.forEach(p => {
    deck.forEach(id => p.deck.push(createCard(id)));
    shuffle(p.deck);
    draw(p, 5);
  });

  render();
}

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
}

function draw(player, n) {
  for (let i = 0; i < n; i++) {
    if (player.deck.length === 0) return;
    player.hand.push(player.deck.pop());
  }
}

/***************
 * 行動処理
 ***************/
function playCard(index) {
  const p = state.currentPlayer;
  const player = state.players[p];
  const card = player.hand[index];

  if (card.type === "sanctuary") {
    if (player.playedSanctuary) return;
    player.playedSanctuary = true;
    player.field.sanctuaries.push(card);
  }

  if (card.type === "follower") {
    if (player.aura < card.cost) return;
    player.aura -= card.cost;
    player.field.followers.push(card);
  }

  if (card.type === "spell") {
    if (player.aura < card.cost) return;
    player.aura -= card.cost;
    card.effect(state, p);
    player.exile.push(card);
  }

  player.hand.splice(index, 1);
  render();
}

function useSanctuary(card) {
  const p = state.currentPlayer;
  if (card.used) return;
  card.used = true;
  card.abilities[0].effect(state, p);
  render();
}

function useFollower(card) {
  const p = state.currentPlayer;
  if (card.used) return;
  card.used = true;
  card.skill(state, p);
  render();
}

function endTurn() {
  const p = state.currentPlayer;
  const player = state.players[p];

  player.field.sanctuaries.forEach(c => c.used = false);
  player.field.followers.forEach(c => c.used = false);
  player.playedSanctuary = false;

  state.currentPlayer ^= 1;
  render();
}

/***************
 * 表示
 ***************/
function render() {
  const p = state.currentPlayer;
  const player = state.players[p];

  document.getElementById("status").innerText =
    `プレイヤー${p + 1}  HP:${player.hp}  霊気:${player.aura}`;

  document.getElementById("hand").innerHTML = "";
  player.hand.forEach((c, i) => {
    const d = document.createElement("div");
    d.className = "card";
    d.innerText = c.name;
    d.onclick = () => playCard(i);
    document.getElementById("hand").appendChild(d);
  });

  document.getElementById("sanctuaries").innerHTML = "";
  player.field.sanctuaries.forEach(c => {
    const d = document.createElement("div");
    d.className = "card";
    d.innerText = c.name;
    d.onclick = () => useSanctuary(c);
    document.getElementById("sanctuaries").appendChild(d);
  });

  document.getElementById("followers").innerHTML = "";
  player.field.followers.forEach(c => {
    const d = document.createElement("div");
    d.className = "card";
    d.innerText = `${c.name} ${c.atk}/${c.hp}`;
    d.onclick = () => useFollower(c);
    document.getElementById("followers").appendChild(d);
  });
}

function exileCard(field, card, player) {
  const i = field.indexOf(card);
  if (i >= 0) {
    field.splice(i, 1);
    player.exile.push(card);
  }
}

init();
