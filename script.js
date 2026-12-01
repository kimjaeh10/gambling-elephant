(() => {
  const STATE_KEY = "gambling-elephant-state-v2";
  const STEAL = "You win! Steal anyone's present.";

  const PROMPTS = {
    roulette: {
      title: "Roulette",
      text: "Time for a game of roulette! Call black or red. If you win, you can steal anyone's present.",
      game: roulette,
    },
    lucky: {
      title: "Lucky You",
      text: "Lucky you! You may trade with anyone if you'd like, or lock your own present.",
    },
    stakes: {
      title: "High or Low Stakes",
      text: "High roller or low roller? Bet big and swap with the biggest present, play it safe and swap with the smallest, or hold your cards and keep what you've got.",
    },
    rps: {
      title: "Rock-Paper-Scissors",
      text: "Rock-paper-scissors with the people on your left and right. Winner chooses which present to keep.",
    },
    number: {
      title: "Lucky Number",
      text: "Pick a random number between 1 and 12.",
      game: numberReveal,
    },
    coin: {
      title: "Coin Flip",
      text: "Coin flip! Call heads or tails. If you're right, you can steal anyone's present.",
      game: coinFlip,
    },
    dealer: {
      title: "Dealer's Choice",
      text: "Dealer's choice! You can pick from any of the previously opened boxes and try your luck.",
    },
    dice: {
      title: "Dice Duel",
      text: "Dice duel! You and anyone you choose roll. The higher roll picks which present to keep.",
      game: diceDuel,
    },
    blackjack: {
      title: "Blackjack",
      text: "Blackjack! If you win, you can steal anyone's present.",
      game: blackjack,
    },
    slots: {
      title: "Slots",
      text: "Slots! If you can get a jackpot within 3 tries, you can steal anyone's present. There's a 33.33% chance of jackpot, promise!",
      game: slots,
    },
    bribe: {
      title: "Bribe the Dealer",
      text: "Bribe the dealer! You can take anyone's present but you have to give them $1. They can't refuse.",
    },
    wheel: {
      title: "Spin the Wheel",
      text: "Spin the wheel!",
      game: prizeWheel,
    },
  };
  const IDS = Object.keys(PROMPTS);
  const BOX_COUNT = IDS.length;

  const COLORS = [
    ["#d62828", "#f6c453"],
    ["#2a9d8f", "#ffffff"],
    ["#6a4c93", "#f6c453"],
    ["#1d6fd6", "#e8f1ff"],
    ["#e76f51", "#2a9d8f"],
    ["#2fa35a", "#d62828"],
    ["#c2185b", "#ffffff"],
    ["#f4a261", "#6a4c93"],
    ["#264653", "#f6c453"],
    ["#ef476f", "#ffd166"],
    ["#118ab2", "#ffd166"],
    ["#8d0801", "#f6c453"],
  ];

  const $ = (id) => document.getElementById(id);
  const grid = $("grid");
  const counter = $("counter");

  let state; // { prompts: promptId[12], opened: boolean[12] }
  let busy = false;

  const shuffle = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const rand = (n) => Math.floor(Math.random() * n);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const el = (tag, cls, html) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  };

  let gen = 0;

  function newGame() {
    gen++;
    busy = false;
    closeOverlay("revealOverlay");
    closeOverlay("doneOverlay");
    delete $("doneOverlay").dataset.shown;
    $("gameArea").innerHTML = "";
    state = { prompts: shuffle(IDS), opened: Array(BOX_COUNT).fill(false) };
    save();
    render();
  }

  function save() {
    sessionStorage.setItem(STATE_KEY, JSON.stringify(state));
  }

  function load() {
    try {
      const s = JSON.parse(sessionStorage.getItem(STATE_KEY));
      if (
        s && s.prompts?.length === BOX_COUNT && s.opened?.length === BOX_COUNT &&
        s.prompts.every((id) => PROMPTS[id])
      ) {
        state = s;
        return true;
      }
    } catch {}
    return false;
  }

  function render() {
    grid.innerHTML = "";
    state.prompts.forEach((id, i) => {
      const [c, r] = COLORS[i % COLORS.length];
      const btn = document.createElement("button");
      btn.className = "gift" + (state.opened[i] ? " opened" : "");
      btn.style.setProperty("--c", c);
      btn.style.setProperty("--r", r);
      btn.setAttribute("aria-label", state.opened[i] ? `Box ${i + 1} (opened): ${PROMPTS[id].title}` : `Open gift box ${i + 1}`);
      btn.innerHTML = `
        <span class="art">
          <svg class="body" viewBox="0 0 100 100"><use href="#art-gift-body"/></svg>
          <svg class="lid" viewBox="0 0 100 100"><use href="#art-gift-lid"/></svg>
          <span class="num">${i + 1}</span>
          <span class="peek"></span>
        </span>`;
      btn.querySelector(".peek").textContent = PROMPTS[id].title;
      btn.addEventListener("click", () => onBoxClick(i, btn));
      grid.appendChild(btn);
    });
    updateCounter();
  }

  function updateCounter() {
    const left = state.opened.filter((o) => !o).length;
    counter.textContent = left === 0 ? "All boxes opened!" : `${left} box${left === 1 ? "" : "es"} left`;
  }

  function onBoxClick(i, btn) {
    if (busy) return;
    if (state.opened[i]) {
      showReveal(i, false);
      return;
    }
    busy = true;
    const myGen = gen;
    btn.classList.add("shaking");
    setTimeout(() => {
      if (myGen !== gen) return;
      btn.classList.remove("shaking");
      btn.classList.add("opening");
      setTimeout(() => {
        if (myGen !== gen) return;
        state.opened[i] = true;
        save();
        btn.classList.remove("opening");
        btn.classList.add("opened");
        btn.setAttribute("aria-label", `Box ${i + 1} (opened): ${PROMPTS[state.prompts[i]].title}`);
        updateCounter();
        showReveal(i, true);
        busy = false;
      }, 450);
    }, 500);
  }

  function showReveal(i, celebrate) {
    const prompt = PROMPTS[state.prompts[i]];
    $("revealTitle").textContent = `Box #${i + 1}`;
    $("revealPrompt").textContent = prompt.text;
    const area = $("gameArea");
    area.innerHTML = "";
    area.closest(".reveal-card").classList.toggle("has-game", !!prompt.game);
    area.closest(".reveal-card").classList.remove("spotlight");
    if (prompt.game) prompt.game(area);
    openOverlay("revealOverlay", GAME_RESERVE[state.prompts[i]] || 0);
    $("closeRevealBtn").focus();
    if (celebrate) {
      confetti();
      if (state.prompts[i] === "lucky") sfx.lucky();
    }
  }

  // Extra natural-height room per game for results that appear later, so nothing shifts or overflows mid-game.
  const GAME_RESERVE = { roulette: 60, coin: 60, dice: 60, blackjack: 60, slots: 60, number: 50, wheel: 60 };
  const BODY_W = 520;

  // Lay the pop-up content out at its natural size, then zoom it to fill the near-fullscreen frame.
  function fitModal(overlay, reserve) {
    const card = overlay.querySelector(".modal");
    const body = card.querySelector(".modal-body");
    const cs = getComputedStyle(card);
    const availW = card.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const availH = card.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    body.style.zoom = 1;
    body.style.minHeight = "";
    if (reserve !== undefined) body.dataset.need = 0;
    const need = Math.max(body.offsetHeight + (reserve || 0), Number(body.dataset.need) || 0);
    body.dataset.need = need;
    body.style.minHeight = need + "px";
    body.style.zoom = Math.max(0.4, Math.min(availW / BODY_W, availH / need));
  }

  function openOverlay(id, reserve = 0) {
    $(id).hidden = false;
    fitModal($(id), reserve);
  }
  addEventListener("resize", () => {
    document.querySelectorAll(".overlay:not([hidden])").forEach((o) => fitModal(o));
  });
  function closeOverlay(id) { $(id).hidden = true; }

  // ---------- Mini-games ----------

  function showResult(area, text, outcome) {
    let r = area.querySelector(".game-result");
    if (!r) r = area.appendChild(el("div"));
    r.className = "game-result" + (outcome ? ` ${outcome}` : "");
    r.textContent = text;
    if (outcome === "win") {
      confetti();
      sfx.win();
    }
  }

  function makeWheel(segments, extraClass) {
    const seg = 360 / segments.length;
    const wrap = el("div", `wheel-wrap ${extraClass || ""}`);
    const wheel = el("div", "wheel");
    wheel.style.background = `conic-gradient(${segments
      .map((s, i) => `${s.color} ${i * seg}deg ${(i + 1) * seg}deg`)
      .join(", ")})`;
    segments.forEach((s, i) => {
      const label = el("div", "wheel-label");
      label.textContent = s.label;
      // Labels point outward from the centre of their slice (0deg = 12 o'clock).
      label.style.transform = `rotate(${i * seg + seg / 2 - 90}deg)`;
      wheel.appendChild(label);
    });
    wrap.append(wheel, el("div", "wheel-pointer"), el("div", "wheel-hub"));

    let rotation = 0;
    const angleNow = () => {
      const m = new DOMMatrix(getComputedStyle(wheel).transform);
      return (Math.atan2(m.b, m.a) * 180) / Math.PI;
    };
    function spinTo(index, ms = 9000, { onDivider } = {}) {
      const jitter = (Math.random() - 0.5) * seg * 0.6;
      const target = (360 - (index * seg + seg / 2 + jitter)) % 360;
      const current = ((rotation % 360) + 360) % 360;
      rotation += 360 * 12 + ((target - current + 360) % 360);
      wheel.style.transition = `transform ${ms}ms cubic-bezier(.12,.7,.15,1)`;
      wheel.style.transform = `rotate(${rotation}deg)`;
      if (onDivider) {
        // Report each slice boundary that passes the pointer, with the current speed (0-1).
        let prev = angleNow(), total = 0, lastSlot = 0, lastT = performance.now();
        const start = lastT;
        const frame = (now) => {
          if (!wheel.isConnected || now - start > ms + 100) return;
          const a = angleNow();
          const d = (a - prev + 360) % 360;
          prev = a;
          total += d;
          const slot = Math.floor(total / seg);
          if (slot !== lastSlot) onDivider(Math.min(1, d / (now - lastT || 16) / 1.5));
          lastSlot = slot;
          lastT = now;
          requestAnimationFrame(frame);
        };
        requestAnimationFrame(frame);
      }
      return wait(ms + 150);
    }
    return { wrap, wheel, seg, angleNow, spinTo };
  }

  function roulette(area) {
    // Green 0, then 18 alternating red/black pockets (odd = red, even = black).
    const pockets = Array.from({ length: 19 }, (_, i) => ({
      label: String(i),
      color: i === 0 ? "#0a7a3d" : i % 2 ? "#c8102e" : "#1b1b1b",
    }));
    const wheel = makeWheel(pockets, "roulette");
    const ball = el("div", "roulette-ball");
    wheel.wrap.appendChild(ball);
    const status = el("p", "game-status", "Place your bet:");
    const buttons = el("div", "game-buttons");
    const red = el("button", "btn", "Bet Red");
    const black = el("button", "btn bet-black", "Bet Black");
    buttons.append(red, black);
    area.append(wheel.wrap, status, buttons);

    const TRACK = 0.9, POCKET = 0.53; // ball radius as a fraction of the wrap radius
    let ballAngle = rand(360);
    function placeBall(angle, radius) {
      const R = wheel.wrap.offsetWidth / 2;
      const rad = (angle * Math.PI) / 180;
      ball.style.transform = `translate(${R * radius * Math.sin(rad)}px, ${-R * radius * Math.cos(rad)}px)`;
    }
    placeBall(ballAngle, TRACK);

    // Ball rolls counter-clockwise on the outer track, then drops into the pockets and slows
    // (never speeds up) until it rests in pocket `i`, riding with the wheel until it stops.
    function rollBall(i, ms) {
      const seg = wheel.seg;
      const norm = (a) => ((a % 360) + 360) % 360;
      const diff = (a, b) => ((((a - b) % 360) + 540) % 360) - 180;
      const target = i * seg + seg / 2; // pocket centre, in wheel coordinates
      const ROLL = 4500, start = performance.now(), from = ballAngle;
      let settle = null, lastSlot = null, lastHop = 0, dropped = false;
      let prevT = 0, prevWheel = wheel.angleNow();
      return new Promise((resolve) => {
        const frame = (now) => {
          if (!ball.isConnected) return resolve();
          const t = now - start;
          const w = wheel.angleNow();
          let angle, radius = POCKET;
          if (t < ROLL) {
            const p = t / 7000;
            angle = from - 360 * 7 * (1 - (1 - p) ** 2);
            radius = TRACK;
          } else {
            if (!settle) {
              // Ball speed relative to the wheel at the hand-off (deg/ms, ball moving backwards).
              const ballSpeed = (360 * 7 * 2 * (1 - t / 7000)) / 7000;
              const wheelSpeed = diff(w, prevWheel) / Math.max(1, t - prevT);
              const v = Math.max(0.12, ballSpeed + wheelSpeed);
              const r0 = norm(from - 360 * 7 * (1 - (1 - t / 7000) ** 2) - w);
              let d = norm(r0 - target);
              while (d < v * 750) d += 360; // at least 1.5s of slowing down
              settle = { t0: t, r0, v, d, dur: (2 * d) / v };
            }
            const { t0, r0, v, d, dur } = settle;
            const tau = Math.min(t - t0, dur);
            // Constant deceleration: covers distance d while speed falls from v to 0.
            const travelled = v * tau - (v * v * tau * tau) / (4 * d);
            angle = w + r0 - travelled;
            const p = tau / dur;
            const drop = Math.min(1, p / 0.35);
            const q = Math.max(0, (p - 0.35) / 0.65);
            const hopPhase = q * 3;
            const hop = q > 0 && q < 1 ? Math.abs(Math.sin(hopPhase * Math.PI)) * (1 - q) * 0.12 : 0;
            radius = TRACK - (TRACK - POCKET) * drop + hop;
            if (q > 0 && Math.floor(hopPhase) > lastHop && q < 1) {
              lastHop = Math.floor(hopPhase);
              sfx.ballBounce(1 - q);
            }
            const slot = Math.floor(norm(angle - w) / seg);
            if (lastSlot !== null && slot !== lastSlot && p < 1) sfx.rattle(1 - p * 0.6);
            lastSlot = slot;
            if (p >= 1 && !dropped) {
              dropped = true;
              sfx.ballDrop();
            }
          }
          prevT = t;
          prevWheel = w;
          ballAngle = angle;
          placeBall(angle, radius);
          const end = Math.max(ms, settle ? settle.t0 + settle.dur : ms);
          if (t < end + 150) requestAnimationFrame(frame);
          else resolve();
        };
        requestAnimationFrame(frame);
      });
    }

    async function bet(color) {
      red.disabled = black.disabled = true;
      (color === "red" ? red : black).classList.add("selected");
      status.textContent = `${color.toUpperCase()} it is… no more bets!`;
      const i = rand(pockets.length);
      sfx.rumble(7);
      const ms = 9000;
      wheel.spinTo(rand(pockets.length), ms);
      await rollBall(i, ms);
      if (!status.isConnected) return;
      const landed = i === 0 ? "green" : i % 2 ? "red" : "black";
      status.textContent = `Landed on ${i} ${landed.toUpperCase()}!`;
      if (landed === color) showResult(area, STEAL, "win");
      else {
        sfx.busted();
        showResult(area, landed === "green" ? "Green zero! The house wins. Keep your present." : "The house wins. Keep your present.", "lose");
      }
    }
    red.addEventListener("click", () => bet("red"));
    black.addEventListener("click", () => bet("black"));
  }

  function numberReveal(area) {
    const next = el("button", "btn", "Next ▶");
    const followUp = el("p", "reveal-followup", "Swap with the person this many spaces to your right.");
    followUp.hidden = true;
    next.addEventListener("click", () => {
      next.hidden = true;
      followUp.hidden = false;
    });
    area.append(next, followUp);
  }

  function coinFlip(area) {
    const status = el("p", "game-status", "Call it:");
    const buttons = el("div", "game-buttons");
    const heads = el("button", "btn btn-secondary", "Heads");
    const tails = el("button", "btn btn-secondary", "Tails");
    buttons.append(heads, tails);
    const stage = el("div", "coin-stage");
    const slowmo = el("div", "slowmo-label", "SLOW MOTION");
    slowmo.hidden = true;
    const coinBtn = el("button", "coin-btn");
    coinBtn.setAttribute("aria-label", "Flip the coin");
    coinBtn.disabled = true;
    const coin = el("div", "coin", '<span class="face heads"><svg><use href="#art-profile"/></svg><small>HEADS</small></span><span class="face tails"><svg><use href="#art-elephant-side"/></svg><small>TAILS</small></span>');
    coinBtn.appendChild(coin);
    stage.append(slowmo, coinBtn);
    area.append(status, buttons, stage);

    let call;
    [heads, tails].forEach((b) =>
      b.addEventListener("click", () => {
        call = b === heads ? "heads" : "tails";
        heads.classList.toggle("selected", b === heads);
        tails.classList.toggle("selected", b === tails);
        coinBtn.disabled = false;
        status.textContent = `You called ${call.toUpperCase()}. Click the coin to flip!`;
      })
    );

    coinBtn.addEventListener("click", async () => {
      coinBtn.disabled = heads.disabled = tails.disabled = true;
      const outcome = Math.random() < 0.5 ? "heads" : "tails";
      const end = 360 * 8 + (outcome === "tails" ? 180 : 0);
      status.textContent = "Flipping…";
      await coin.animate(
        [
          { transform: "translateY(0) rotateX(0deg) scale(1)", easing: "cubic-bezier(.3,0,.7,1)" },
          { transform: `translateY(-100px) rotateX(${end - 900}deg) scale(1.35)`, offset: 0.2, easing: "ease-out" },
          { transform: `translateY(-120px) rotateX(${end - 220}deg) scale(1.5)`, offset: 0.4, easing: "ease-in-out" },
          // Slow-motion stretch: barely turning, the coin teeters on its edge.
          { transform: `translateY(-110px) rotateX(${end - 40}deg) scale(1.55)`, offset: 0.88, easing: "ease-in" },
          { transform: `translateY(0) rotateX(${end}deg) scale(1.15)` },
        ],
        { duration: 7500, fill: "forwards" }
      ).ready;
      const later = (ms, fn) => setTimeout(() => coin.isConnected && fn(), ms);
      sfx.coinFlick();
      // Whooshes for each turn, spreading out as the coin slows.
      [0, 90, 180, 270, 360, 460, 570, 690, 830, 990, 1180, 1420, 1720, 2100, 2550].forEach((ms, i) =>
        sfx.coinWhoosh(ms / 1000, 0.25 - i * 0.01)
      );
      later(3000, () => {
        slowmo.hidden = false;
        sfx.slowmoIn();
        [0.9, 2.1].forEach((at) => sfx.slowWhoom(at));
      });
      later(6550, sfx.speedUp);
      later(7450, sfx.coinLand);
      await wait(7550);
      slowmo.hidden = true;
      status.textContent = `It's ${outcome.toUpperCase()}!`;
      if (outcome === call) showResult(area, STEAL, "win");
      else showResult(area, "Wrong call. Keep your present.", "lose");
    });
  }

  const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  // Cube rotation [x, y] that brings each value to the front (opposite faces sum to 7).
  const DIE_FRONT = { 1: [0, 0], 2: [-90, 0], 3: [0, -90], 4: [0, 90], 5: [90, 0], 6: [0, 180] };

  function makeDie() {
    const wrap = el("div", "die3d");
    const shadow = el("div", "die-shadow");
    const bounce = el("div", "die-bounce");
    const tilt = el("div", "die-tilt");
    const cube = el("div", "cube");
    cube.innerHTML =
      '<b class="core cx"></b><b class="core cy"></b><b class="core cz"></b>' +
      [1, 2, 3, 4, 5, 6]
        .map((n) => `<div class="face f${n}">${Array.from({ length: 9 }, (_, k) => `<i${PIPS[n].includes(k) ? ' class="on"' : ""}></i>`).join("")}</div>`)
        .join("");
    tilt.appendChild(cube);
    bounce.appendChild(tilt);
    wrap.append(shadow, bounce);

    let [rx, ry] = DIE_FRONT[rand(6) + 1];
    let rz = 0;
    const transform = () => `rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg)`;
    cube.style.transform = transform();
    // Smallest angle at least `turns` full spins ahead that is equivalent to `base`.
    const ahead = (cur, base, turns) => {
      const t = cur + 360 * turns;
      return t + ((((base - t) % 360) + 360) % 360);
    };

    wrap.roll = async (n, ms) => {
      const from = transform();
      rx = ahead(rx, DIE_FRONT[n][0], 3);
      ry = ahead(ry, DIE_FRONT[n][1], 2);
      rz += 360;
      const to = transform();
      const spin = cube.animate([{ transform: from }, { transform: to }], {
        duration: ms,
        easing: "cubic-bezier(.2,.65,.3,1)",
        fill: "forwards",
      });
      // Seen from above, a bounce means the die rises toward you (bigger) and its shadow drifts away.
      const hops = [[0.18, 1], [0.36, 0], [0.5, 0.5], [0.62, 0], [0.72, 0.2], [0.8, 0], [0.87, 0.06], [0.92, 0]];
      const frames = (f) => [f(0), ...hops.map(([offset, h]) => ({ offset, ...f(h), easing: h ? "ease-in" : "ease-out" })), f(0)];
      bounce.animate(frames((h) => ({ transform: `scale(${1 + h * 0.3})`, easing: "ease-out" })), { duration: ms });
      shadow.animate(
        frames((h) => ({
          transform: `translate(${12 + h * 26}px, ${16 + h * 34}px) scale(${1 + h * 0.25})`,
          opacity: 0.55 - h * 0.3,
          filter: `blur(${4 + h * 10}px)`,
          easing: "ease-out",
        })),
        { duration: ms }
      );
      hops.filter(([, h]) => h === 0).forEach(([offset], i) =>
        setTimeout(() => wrap.isConnected && sfx.clack(1 - i * 0.22), offset * ms)
      );
      await spin.finished;
      cube.style.transform = to;
      spin.cancel();
    };
    return wrap;
  }

  function diceDuel(area) {
    const row = el("div", "dice-row");
    const players = ["You", "Challenger"].map((name) => {
      const box = el("div", "duelist");
      const die = makeDie();
      const num = el("div", "die-num", "&nbsp;");
      box.append(die, el("div", "duelist-name", name), num);
      row.appendChild(box);
      return { name, box, die, num };
    });
    const roll = el("button", "btn", "Roll!");
    area.append(row, roll);

    roll.addEventListener("click", async () => {
      roll.disabled = true;
      area.querySelector(".game-result")?.remove();
      const values = players.map(() => rand(6) + 1);
      players.forEach((p) => {
        p.box.classList.remove("winner");
        p.num.innerHTML = "&nbsp;";
      });
      await Promise.all(players.map((p, i) => p.die.roll(values[i], i ? 3600 : 3200)));
      if (!row.isConnected) return;
      players.forEach((p, i) => (p.num.textContent = values[i]));
      const [a, b] = values;
      if (a === b) {
        showResult(area, `Tie at ${a}! Roll again.`);
        roll.disabled = false;
        roll.textContent = "Roll again!";
        return;
      }
      const winner = a > b ? players[0] : players[1];
      winner.box.classList.add("winner");
      showResult(area, `${winner.name === "You" ? "You win" : "Challenger wins"}! Pick which present to keep.`, "win");
    });
  }

  function blackjack(area) {
    const SUITS = ["♠", "♥", "♦", "♣"];
    const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
    // Headwear drawn in the suit colour: crown (K), tiara (Q), plumed cap (J).
    const HATS = {
      K: '<path d="M3 15 4 5l5 5 3-8 3 8 5-5 1 10z"/><rect x="3" y="16" width="18" height="3" rx="1"/><circle cx="12" cy="2" r="1.6"/>',
      Q: '<path d="M3 16c2-7 5-10 9-10s7 3 9 10z"/><circle cx="12" cy="3.5" r="2"/><circle cx="6" cy="8" r="1.4"/><circle cx="18" cy="8" r="1.4"/><rect x="3" y="16" width="18" height="3" rx="1"/>',
      J: '<path d="M4 16c0-6 4-9 9-9 4 0 7 3 7 9z"/><path d="M14 7c2-5 6-6 8-5-1 2-3 5-7 6z"/><rect x="3" y="16" width="18" height="3" rx="1"/>',
    };
    const L = 25, M = 50, R = 75;
    const four = [[L, 8], [R, 8], [L, 92], [R, 92]];
    const six = [...four, [L, 50], [R, 50]];
    const eight = [...four, [L, 36], [R, 36], [L, 64], [R, 64]];
    const PIP_LAYOUT = {
      2: [[M, 8], [M, 92]],
      3: [[M, 8], [M, 50], [M, 92]],
      4: four,
      5: [...four, [M, 50]],
      6: six,
      7: [...six, [M, 29]],
      8: [...six, [M, 29], [M, 71]],
      9: [...eight, [M, 50]],
      10: [...eight, [M, 22], [M, 78]],
    };

    const table = el("div", "bj-table");
    const shoe = el("div", "bj-shoe", '<span class="cb"></span>'.repeat(4));
    const dealerLabel = el("div", "bj-label", "Dealer");
    const dealerRow = el("div", "bj-hand");
    const playerLabel = el("div", "bj-label", "You");
    const playerRow = el("div", "bj-hand");
    table.append(shoe, dealerLabel, dealerRow, playerLabel, playerRow);
    const buttons = el("div", "game-buttons");
    const hit = el("button", "btn", "Hit");
    const stand = el("button", "btn btn-secondary", "Stand");
    const again = el("button", "btn", "Deal again");
    buttons.append(hit, stand, again);
    area.append(table, buttons);

    let deck, player, dealer, holeCard;
    const gone = () => !table.isConnected;
    const setButtons = (on) => (hit.disabled = stand.disabled = !on);

    const value = (hand) => {
      let v = 0, aces = 0;
      for (const c of hand) {
        if (c.r === "A") { v += 11; aces++; }
        else v += ["J", "Q", "K"].includes(c.r) ? 10 : Number(c.r);
      }
      while (v > 21 && aces) { v -= 10; aces--; }
      return v;
    };
    const isBlackjack = (hand) => hand.length === 2 && value(hand) === 21;

    function updateLabels() {
      const hidden = holeCard && holeCard.classList.contains("down");
      const visible = hidden ? dealer.filter((_, i) => i !== 1) : dealer;
      dealerLabel.textContent = dealer.length ? `Dealer: ${value(visible)}${hidden ? " + ?" : ""}` : "Dealer";
      playerLabel.textContent = player.length ? `You: ${value(player)}` : "You";
    }

    function cardEl(c) {
      const card = el("div", `pcard${"♥♦".includes(c.s) ? " red" : ""}`);
      const idx = (pos) => `<div class="idx ${pos}"><b>${c.r}</b><span>${c.s}</span></div>`;
      let center;
      if (c.r === "A") center = `<div class="ace">${c.s}</div>`;
      else if (HATS[c.r]) {
        const half = `<div class="court-half"><svg viewBox="0 0 24 20" fill="currentColor">${HATS[c.r]}</svg><b>${c.r}</b><span>${c.s}</span></div>`;
        center = `<div class="face-art">${half}${half.replace("court-half", "court-half flip")}</div>`;
      }
      else
        center = `<div class="pips">${PIP_LAYOUT[c.r]
          .map(([x, y]) => `<span style="left:${x}%;top:${y}%"${y > 50 ? ' class="flip"' : ""}>${c.s}</span>`)
          .join("")}</div>`;
      card.innerHTML = `<div class="pcard-inner"><div class="pcard-face pcard-front">${idx("tl")}${center}${idx("br")}</div><div class="pcard-face pcard-back cb"></div></div>`;
      return card;
    }

    // Card flies out of the shoe, flipping face-up as it lands (unless dealt face down).
    async function dealTo(hand, row, faceDown = false) {
      const c = deck.pop();
      hand.push(c);
      const card = cardEl(c);
      if (faceDown) {
        card.classList.add("down");
        holeCard = card;
      }
      const before = [...row.children].map((n) => [n, n.getBoundingClientRect().left]);
      row.appendChild(card);
      // Screen px -> the card's own px (the pop-up is zoomed and may still be popping in).
      const k = card.getBoundingClientRect().width / card.offsetWidth || 1;
      before.forEach(([n, x]) => {
        const dx = (x - n.getBoundingClientRect().left) / k;
        if (dx) n.animate([{ transform: `translateX(${dx}px)` }, { transform: "none" }], { duration: 400, easing: "ease-out" });
      });
      const s = shoe.getBoundingClientRect();
      const r = card.getBoundingClientRect();
      const dx = (s.left + s.width / 2 - (r.left + r.width / 2)) / k;
      const dy = (s.top + s.height / 2 - (r.top + r.height / 2)) / k;
      sfx.cardSlide();
      setTimeout(() => card.isConnected && sfx.cardLand(), 700);
      const fly = card.animate(
        [
          { transform: `translate(${dx}px, ${dy}px) rotate(-35deg) scale(.85)`, boxShadow: "0 2px 4px rgba(0,0,0,.4)" },
          { transform: "translate(0, -14px) rotate(4deg) scale(1.08)", boxShadow: "0 18px 24px rgba(0,0,0,.45)", offset: 0.75 },
          { transform: "none", boxShadow: "0 3px 8px rgba(0,0,0,.35)" },
        ],
        { duration: 750, easing: "cubic-bezier(.25,.8,.35,1)" }
      );
      if (!faceDown) {
        card.querySelector(".pcard-inner").animate(
          [{ transform: "rotateY(180deg)" }, { transform: "rotateY(180deg)", offset: 0.5 }, { transform: "rotateY(0deg)" }],
          { duration: 750, easing: "ease-in-out" }
        );
        setTimeout(() => card.isConnected && sfx.flip(), 450);
      }
      await fly.finished;
      updateLabels();
      await wait(250);
    }

    async function revealHole() {
      if (!holeCard?.classList.contains("down")) return;
      holeCard.classList.remove("down");
      sfx.flip();
      await holeCard.querySelector(".pcard-inner").animate(
        [{ transform: "rotateY(180deg) scale(1)" }, { transform: "rotateY(90deg) scale(1.15)" }, { transform: "rotateY(0deg) scale(1)" }],
        { duration: 700, easing: "ease-in-out" }
      ).finished;
      updateLabels();
      await wait(400);
    }

    function finish(text, outcome) {
      setButtons(false);
      showResult(area, text, outcome);
      if (outcome === "push") again.hidden = false;
    }

    async function settle() {
      await revealHole();
      if (gone()) return;
      const p = value(player), d = value(dealer);
      if (p > 21) return finish("Bust! The house wins. Keep your present.", "lose");
      if (isBlackjack(player) && !isBlackjack(dealer)) return finish("BLACKJACK! " + STEAL, "win");
      if (isBlackjack(dealer) && !isBlackjack(player)) return finish("Dealer has blackjack. Keep your present.", "lose");
      if (d > 21) return finish("Dealer busts! " + STEAL, "win");
      if (p > d) return finish(`${p} beats ${d}! ` + STEAL, "win");
      if (p < d) return finish(`${d} beats ${p}. The house wins. Keep your present.`, "lose");
      finish(`Push at ${p}! It's a tie. Deal again.`, "push");
    }

    async function deal() {
      deck = shuffle(SUITS.flatMap((s) => RANKS.map((r) => ({ r, s }))));
      player = [];
      dealer = [];
      holeCard = null;
      dealerRow.innerHTML = playerRow.innerHTML = "";
      area.querySelector(".game-result")?.remove();
      again.hidden = true;
      setButtons(false);
      updateLabels();
      await wait(300);
      // Real dealing order: player, dealer, player, dealer (face down).
      for (const [hand, row, down] of [[player, playerRow], [dealer, dealerRow], [player, playerRow], [dealer, dealerRow, true]]) {
        if (gone()) return;
        await dealTo(hand, row, down);
      }
      if (gone()) return;
      if (isBlackjack(player) || isBlackjack(dealer)) return settle();
      setButtons(true);
    }

    hit.addEventListener("click", async () => {
      setButtons(false);
      await dealTo(player, playerRow);
      if (gone()) return;
      if (value(player) > 21) return settle();
      if (value(player) === 21) return dealerTurn();
      setButtons(true);
    });

    async function dealerTurn() {
      setButtons(false);
      await revealHole();
      while (!gone() && value(dealer) < 17) {
        await wait(350);
        await dealTo(dealer, dealerRow);
      }
      if (!gone()) settle();
    }
    stand.addEventListener("click", dealerTurn);
    again.addEventListener("click", deal);
    deal();
  }

  // Tiny synthesized sound effects (no audio files needed).
  const sfx = (() => {
    let ctx;
    function audio() {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = ctx || new AC();
      if (ctx.state === "suspended") ctx.resume();
      return ctx;
    }
    // Short filtered noise burst: card swishes, flips and dice clacks.
    function noise(dur, { vol = 0.3, freq = 2500, at = 0 } = {}) {
      if (!audio()) return;
      const len = Math.floor(ctx.sampleRate * dur);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.value = vol;
      src.connect(filter).connect(g).connect(ctx.destination);
      src.start(ctx.currentTime + at);
    }
    // Noise with a swell envelope and a filter sweep: whooshes, swishes and rumbles.
    function sweep(dur, { vol = 0.3, from = 3000, to = from, type = "bandpass", q = 1, at = 0, attack = 0.3 } = {}) {
      if (!audio()) return;
      const len = Math.floor(ctx.sampleRate * dur);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const t = ctx.currentTime + at;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = type;
      filter.Q.value = q;
      filter.frequency.setValueAtTime(from, t);
      filter.frequency.exponentialRampToValueAtTime(to, t + dur);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + dur * attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(filter).connect(g).connect(ctx.destination);
      src.start(t);
    }
    // Metallic ring made of slightly inharmonic partials.
    function ring(freq, dur, { vol = 0.08, at = 0 } = {}) {
      [1, 2.76, 5.4].forEach((m, i) => tone(freq * m, dur / (i + 1), { type: "sine", vol: vol / (i + 1), at }));
    }
    function tone(freq, dur, { type = "square", vol = 0.05, at = 0, to } = {}) {
      if (!audio()) return;
      const t = ctx.currentTime + at;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + dur + 0.05);
    }
    return {
      tick: () => tone(1500, 0.025, { vol: 0.025 }),
      // Card leaving the shoe: a fast papery "fffp", then a soft slap on the felt.
      cardSlide: () => {
        sweep(0.16, { vol: 0.5, from: 7000, to: 2500, type: "highpass", attack: 0.15 });
        sweep(0.1, { vol: 0.25, from: 3500, to: 1800, q: 0.8, at: 0.03, attack: 0.2 });
      },
      cardLand: () => {
        sweep(0.05, { vol: 0.9, from: 1400, to: 500, type: "lowpass", attack: 0.05 });
        sweep(0.04, { vol: 0.25, from: 5000, to: 3000, type: "highpass", attack: 0.05 });
      },
      // Card being turned over: a crisp flick.
      flip: () => {
        sweep(0.035, { vol: 0.6, from: 6000, to: 3500, type: "highpass", attack: 0.1 });
        sweep(0.07, { vol: 0.2, from: 2500, to: 1200, at: 0.02, attack: 0.3 });
      },
      // Roulette: ball rattling over a pocket divider, a rolling rumble, and the ball dropping in.
      rattle: (v = 1) => {
        tone(2600 + Math.random() * 600, 0.015, { type: "triangle", vol: 0.05 * v });
        sweep(0.02, { vol: 0.18 * v, from: 4000, type: "highpass" });
      },
      rumble: (sec) => sweep(sec, { vol: 0.35, from: 900, to: 250, q: 0.7, attack: 0.04 }),
      ballDrop: () => {
        [0, 0.13, 0.22, 0.28].forEach((at, i) => {
          tone(1900 - i * 150, 0.04, { type: "triangle", vol: 0.12 / (i + 1), at });
          sweep(0.03, { vol: 0.3 / (i + 1), from: 3000, type: "highpass", at });
        });
      },
      // Coin flip.
      coinFlick: () => ring(2400, 0.5, { vol: 0.07 }),
      coinWhoosh: (at, vol = 0.25) => sweep(0.12, { vol, from: 1800, to: 900, at, attack: 0.5 }),
      slowmoIn: () => {
        // "Tape slowing down" pitch drop into a deep drone.
        tone(420, 0.9, { type: "sawtooth", vol: 0.08, to: 55 });
        tone(210, 0.9, { type: "sawtooth", vol: 0.06, to: 30 });
        sweep(1, { vol: 0.35, from: 2500, to: 150, type: "lowpass", attack: 0.1 });
        tone(55, 3.4, { type: "sine", vol: 0.25, at: 0.8 });
      },
      slowWhoom: (at) => {
        sweep(0.9, { vol: 0.5, from: 300, to: 120, type: "lowpass", at, attack: 0.55 });
        ring(520, 1.2, { vol: 0.05, at: at + 0.45 });
      },
      speedUp: () => sweep(0.8, { vol: 0.3, from: 200, to: 4000, attack: 0.9 }),
      coinLand: () => {
        [0, 0.18, 0.3, 0.38, 0.44].forEach((at, i) => ring(1800 + i * 90, 0.35 / (i + 1), { vol: 0.09 / (i + 1), at }));
      },
      clack: (v = 1) => {
        noise(0.05, { vol: 0.7 * v, freq: 1600 });
        tone(950, 0.04, { vol: 0.04 * v });
      },
      thunk: () => tone(170, 0.2, { type: "triangle", vol: 0.3, to: 60 }),
      // Prize wheel: a flapper clicking past each peg, plus a launch whoosh.
      wheelTick: (v = 1) => {
        const s = 0.35 + 0.65 * v;
        tone(700 + 700 * v, 0.045, { type: "triangle", vol: 0.14 * s, to: 420 });
        sweep(0.03, { vol: 0.5 * s, from: 3200, type: "highpass", attack: 0.05 });
      },
      wheelLaunch: () => {
        sweep(1.4, { vol: 0.35, from: 300, to: 2600, attack: 0.5 });
        tone(220, 1.2, { type: "sawtooth", vol: 0.03, to: 520 });
      },
      // Brass fanfare: "ta-ta-ta-TAAA, ta-ta TAAAA" in C major, with a bass, a drum roll and a cymbal crash.
      fanfare: () => {
        if (!audio()) return;
        const brass = (freq, at, dur, vol = 0.07) => {
          const t = ctx.currentTime + at;
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(vol, t + 0.03);
          g.gain.setValueAtTime(vol, t + Math.max(0.04, dur - 0.08));
          g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
          const f = ctx.createBiquadFilter();
          f.type = "lowpass";
          f.Q.value = 2;
          f.frequency.setValueAtTime(700, t);
          f.frequency.exponentialRampToValueAtTime(3600, t + 0.09);
          f.frequency.exponentialRampToValueAtTime(2200, t + dur);
          f.connect(g).connect(ctx.destination);
          [-6, 6].forEach((detune) => {
            const o = ctx.createOscillator();
            o.type = "sawtooth";
            o.frequency.value = freq;
            o.detune.value = detune;
            o.connect(f);
            o.start(t);
            o.stop(t + dur + 0.05);
          });
        };
        const [C4, E4, G4, C5, E5, G5] = [261.63, 329.63, 392, 523.25, 659.25, 783.99];
        // Opening triplet, then a held C chord.
        [0, 0.15, 0.3].forEach((at) => {
          brass(G4, at, 0.13);
          brass(C5, at, 0.13, 0.05);
        });
        [C4, G4, C5, E5].forEach((f, i) => brass(f, 0.45, 0.6, i === 3 ? 0.05 : 0.065));
        // Answering phrase, ending on a long, big chord.
        brass(G4, 1.1, 0.15);
        brass(C5, 1.1, 0.15, 0.05);
        brass(C5, 1.27, 0.15);
        brass(E5, 1.27, 0.15, 0.05);
        [C4, G4, C5, E5, G5].forEach((f, i) => brass(f, 1.45, 1.5, i === 4 ? 0.05 : 0.07));
        tone(130.81, 1.5, { type: "triangle", vol: 0.14, at: 1.45 });
        tone(65.41, 0.6, { type: "sine", vol: 0.25, at: 0.45, to: 60 });
        // Snare roll into the last chord, a timpani hit and a cymbal crash.
        for (let i = 0; i < 12; i++) noise(0.08, { vol: 0.1 + i * 0.012, freq: 3000, at: 0.8 + i * 0.05 });
        tone(110, 0.5, { type: "sine", vol: 0.4, at: 1.45, to: 55 });
        sweep(1.8, { vol: 0.16, from: 9000, to: 5000, type: "highpass", at: 1.45, attack: 0.02 });
      },
      lucky: () => sfx.fanfare(),
      lever: () => tone(420, 0.3, { type: "sawtooth", vol: 0.06, to: 90 }),
      heartbeat: () => {
        tone(75, 0.15, { type: "sine", vol: 0.6, to: 40 });
        tone(75, 0.15, { type: "sine", vol: 0.4, at: 0.2, to: 40 });
      },
      riser: (sec) => tone(180, sec, { type: "sawtooth", vol: 0.025, to: 900 }),
      // Bright, happy win: quick rising major arpeggio, a big sparkly chord and twinkles.
      win: () => {
        const C = [523.25, 659.25, 783.99, 1046.5];
        C.forEach((f, i) => {
          tone(f, 0.28, { type: "triangle", vol: 0.11, at: i * 0.085 });
          tone(f * 2, 0.18, { type: "sine", vol: 0.03, at: i * 0.085 });
        });
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f) => tone(f, 1.5, { type: "triangle", vol: 0.055, at: 0.38 }));
        tone(261.63, 1.5, { type: "sine", vol: 0.12, at: 0.38 });
        [2093, 2637, 3136, 2637, 3520, 3136, 4186].forEach((f, i) =>
          tone(f, 0.16, { type: "sine", vol: 0.035, at: 0.5 + i * 0.09 })
        );
      },
      ballBounce: (v = 1) => {
        tone(2100 + Math.random() * 400, 0.03, { type: "triangle", vol: 0.12 * v + 0.03 });
        sweep(0.025, { vol: 0.35 * v + 0.08, from: 3500, type: "highpass" });
      },
      // Sad-trombone "wah wah wah waaah" with a low thud for a lost bet.
      busted: () => {
        [[311, 0, 0.4], [293, 0.45, 0.4], [277, 0.9, 0.4], [261, 1.35, 1.3]].forEach(([f, at, d], i) => {
          tone(f, d, { type: "sawtooth", vol: 0.1, at, to: i === 3 ? f * 0.82 : f * 0.97 });
          tone(f * 2, d, { type: "square", vol: 0.02, at, to: i === 3 ? f * 1.64 : f * 1.94 });
        });
        tone(110, 0.3, { type: "sine", vol: 0.3, to: 50 });
      },
      lose: () =>
        [392, 370, 349, 330].forEach((f, i) =>
          tone(f, i === 3 ? 1 : 0.35, { type: "sawtooth", vol: 0.05, at: i * 0.38, to: i === 3 ? f * 0.8 : undefined })
        ),
    };
  })();

  function slots(area) {
    const art = (id, label) =>
      `<svg role="img" aria-label="${label}" viewBox="0 0 64 64"><use href="#art-${id}"/></svg>`;
    const SYMBOLS = [
      art("snowman", "snowman"),
      art("santa", "Santa"),
      art("present", "present"),
      art("tree", "Christmas tree"),
      art("candy", "candy cane"),
      art("snowflake", "snowflake"),
    ];
    const pick = (exclude) => {
      let sym;
      do sym = SYMBOLS[rand(SYMBOLS.length)];
      while (sym === exclude);
      return sym;
    };

    const card = area.closest(".reveal-card");
    const announcer = el("div", "slot-announcer", "Pull the lever!");
    const machine = el("div", "slot-machine");
    const bulbs = (pos) => el("div", `bulbs ${pos}`, "<i></i>".repeat(11));
    const reelsRow = el("div", "slot-reels");
    const reels = [0, 1, 2].map(() => {
      const reel = el("div", "reel", `<span>${pick()}</span>`);
      reelsRow.appendChild(reel);
      return reel;
    });
    const banner = el("div", "slot-banner", "JACKPOT!!!");
    banner.hidden = true;
    const lever = el("button", "slot-lever", '<span class="stick"></span><span class="knob"></span>');
    lever.setAttribute("aria-label", "Pull the lever");
    machine.append(bulbs("top"), el("div", "slot-title", "★ JACKPOT ★"), reelsRow, bulbs("bottom"), banner, lever);
    const tries = el("div", "tries");
    const spin = el("button", "btn", "SPIN");
    area.append(announcer, machine, tries, spin);

    let left = 3;
    let spinning = false;
    const drawTries = () => {
      tries.innerHTML =
        (left === 1 ? "LAST CHANCE! " : "Tries left: ") +
        '<i class="try-coin"></i>'.repeat(left) +
        '<i class="try-coin spent"></i>'.repeat(3 - left);
      tries.classList.toggle("last", left === 1);
    };
    drawTries();

    const announce = (text) => {
      announcer.textContent = text;
      announcer.classList.remove("pop");
      void announcer.offsetWidth;
      announcer.classList.add("pop");
    };
    const land = (reel) => {
      reel.classList.remove("landed");
      void reel.offsetWidth;
      reel.classList.add("landed");
      sfx.thunk();
    };

    // Blurry fast spin, then a scripted crawl through `frames` ([symbol, ms] pairs); lands on the last one.
    async function runReel(reel, fastMs, frames) {
      const face = reel.firstChild;
      reel.classList.add("spinning");
      const iv = setInterval(() => (face.innerHTML = pick()), 60);
      await wait(fastMs);
      clearInterval(iv);
      reel.classList.remove("spinning");
      for (const [sym, ms] of frames) {
        if (!reel.isConnected) return;
        face.innerHTML = sym;
        sfx.tick();
        await wait(ms);
      }
    }
    const normalFrames = (final) => [...[90, 120, 160, 210, 280].map((ms) => [pick(), ms]), [final, 0]];

    async function play() {
      if (spinning || left === 0) return;
      spinning = true;
      spin.disabled = lever.disabled = true;
      left--;
      const lastSpin = left === 0;
      drawTries();
      area.querySelector(".game-result")?.remove();
      machine.classList.remove("fizzle");
      machine.classList.add("spinning");
      lever.classList.remove("pulled");
      void lever.offsetWidth;
      lever.classList.add("pulled");
      sfx.lever();
      announce(lastSpin ? "Last spin…" : "Spinning…");

      const jackpot = Math.random() < 1 / 3;
      let final;
      if (jackpot) {
        const sym = pick();
        final = [sym, sym, sym];
      } else if (Math.random() < 0.5) {
        // Cosmetic near miss: odds are unchanged, it just looks closer.
        const sym = pick();
        final = [sym, sym, pick(sym)];
      } else {
        do final = [pick(), pick(), pick()];
        while (final[0] === final[1]);
      }
      const nearMiss = final[0] === final[1];
      const target = final[0];

      const ticker = setInterval(sfx.tick, 90);
      setTimeout(() => clearInterval(ticker), 4300);

      let crawl;
      if (nearMiss) {
        // Crawls slowly, passing the matching symbol before it lands.
        crawl = [140, 180, 230, 290, 360, 440, 530, 640, 780, 0].map((ms, i) => [i % 2 ? target : pick(target), ms]);
        crawl[crawl.length - 1][0] = final[2];
      }
      // All three reels start together and stop one after another.
      const r0 = runReel(reels[0], 1800, normalFrames(final[0]));
      const r1 = runReel(reels[1], 3260, normalFrames(final[1]));
      const r2 = runReel(reels[2], 4300, nearMiss ? crawl : normalFrames(final[2]));
      // The reveal may be closed mid-spin; stop all effects if so.
      const gone = () => !machine.isConnected;
      await r0;
      if (gone()) return clearInterval(ticker);
      land(reels[0]);
      await r1;
      if (gone()) return clearInterval(ticker);
      land(reels[1]);

      let heartbeat;
      if (nearMiss) {
        announce("TWO IN A ROW!");
        card.classList.add("spotlight");
        machine.classList.add("tense");
        reels[2].classList.add("suspense");
        sfx.heartbeat();
        heartbeat = setInterval(sfx.heartbeat, 900);
        sfx.riser(4.2);
      }
      await r2;
      if (gone()) return clearInterval(heartbeat);
      if (nearMiss) {
        clearInterval(heartbeat);
        card.classList.remove("spotlight");
        machine.classList.remove("tense");
        reels[2].classList.remove("suspense");
      }
      land(reels[2]);
      machine.classList.remove("spinning");

      if (jackpot) {
        machine.classList.add("jackpot");
        banner.hidden = false;
        tries.textContent = "WINNER!";
        tries.classList.remove("last");
        announcer.textContent = "";
        confetti(260);
        showResult(area, "JACKPOT! " + STEAL, "win");
        return;
      }
      machine.classList.add("fizzle");
      sfx.lose();
      announce(nearMiss ? "SO CLOSE!!!" : "No luck…");
      if (lastSpin) {
        showResult(area, "Out of tries. Keep your present.", "lose");
      } else {
        showResult(area, `${left} ${left === 1 ? "try" : "tries"} left. Pull again!`);
        spin.textContent = left === 1 ? "LAST SPIN!" : "SPIN";
        spin.disabled = lever.disabled = false;
        spinning = false;
      }
    }
    spin.addEventListener("click", play);
    lever.addEventListener("click", play);
  }

  function prizeWheel(area) {
    const options = [
      { label: "Lock your own present", color: "#2a9d8f", result: "Lock your own present! Nobody can take it.", outcome: "win" },
      { label: "Steal anyone's present", color: "#d62828", result: "Steal anyone's present!", outcome: "win" },
      { label: "Everyone pass LEFT", color: "#1d6fd6", result: "Everyone move your present to the left!" },
      { label: "Everyone pass RIGHT", color: "#6a4c93", result: "Everyone move your present to the right!" },
    ];
    const wheel = makeWheel(options, "prize");
    const spin = el("button", "btn", "SPIN");
    area.append(wheel.wrap, spin);
    spin.addEventListener("click", async () => {
      spin.disabled = true;
      const i = rand(options.length);
      sfx.wheelLaunch();
      await wheel.spinTo(i, 9000, { onDivider: sfx.wheelTick });
      showResult(area, options[i].result, options[i].outcome);
    });
  }

  // ---------- Navigation & modals ----------

  const PAGE_KEY = "gambling-elephant-page";
  const pages = [...document.querySelectorAll(".page")];
  const dots = [...document.querySelectorAll("#dots span")];

  function goTo(n) {
    pages.forEach((p) => (p.hidden = Number(p.dataset.page) !== n));
    dots.forEach((d, i) => d.classList.toggle("active", i === n - 1));
    $("dots").hidden = n === 4;
    sessionStorage.setItem(PAGE_KEY, String(n));
    scrollTo(0, 0);
  }

  document.querySelectorAll("[data-goto]").forEach((el) =>
    el.addEventListener("click", () => goTo(Number(el.dataset.goto)))
  );

  $("closeRevealBtn").addEventListener("click", () => {
    closeOverlay("revealOverlay");
    $("gameArea").innerHTML = "";
    if (state.opened.every(Boolean) && !$("doneOverlay").dataset.shown) {
      $("doneOverlay").dataset.shown = "1";
      openOverlay("doneOverlay");
      confetti(260);
    }
  });

  $("newGameBtn").addEventListener("click", () => {
    const anyOpened = state.opened.some(Boolean);
    if (!anyOpened || confirm("Start a new game? All boxes will be reshuffled.")) {
      delete $("doneOverlay").dataset.shown;
      newGame();
    }
  });

  $("playAgainBtn").addEventListener("click", () => {
    closeOverlay("doneOverlay");
    delete $("doneOverlay").dataset.shown;
    newGame();
    goTo(3);
  });
  $("reviewBtn").addEventListener("click", () => closeOverlay("doneOverlay"));

  // Close overlays with Escape / backdrop click
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    closeOverlay("doneOverlay");
    if (!$("revealOverlay").hidden) $("closeRevealBtn").click();
  });
  document.querySelectorAll(".overlay").forEach((ov) => {
    ov.addEventListener("click", (e) => {
      // The reveal stays open on backdrop clicks so mini-games aren't closed by accident.
      if (e.target === ov && ov.id !== "revealOverlay") closeOverlay(ov.id);
    });
  });

  // Confetti
  const canvas = $("confetti");
  const ctx = canvas.getContext("2d");
  let pieces = [];
  let animating = false;

  function resize() {
    canvas.width = innerWidth * devicePixelRatio;
    canvas.height = innerHeight * devicePixelRatio;
  }
  addEventListener("resize", resize);
  resize();

  function confetti(n = 140) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const palette = ["#f6c453", "#d62828", "#2fa35a", "#ffffff", "#1d6fd6", "#ef476f"];
    const W = canvas.width, H = canvas.height;
    for (let k = 0; k < n; k++) {
      pieces.push({
        x: W / 2 + (Math.random() - 0.5) * W * 0.3,
        y: H * 0.45,
        vx: (Math.random() - 0.5) * 24 * devicePixelRatio,
        vy: (-Math.random() * 22 - 8) * devicePixelRatio,
        w: (6 + Math.random() * 8) * devicePixelRatio,
        h: (4 + Math.random() * 6) * devicePixelRatio,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.4,
        color: palette[Math.floor(Math.random() * palette.length)],
        life: 0,
      });
    }
    if (!animating) {
      animating = true;
      requestAnimationFrame(tick);
    }
  }

  function tick() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    pieces = pieces.filter((p) => p.y < canvas.height + 40 && p.life < 400);
    for (const p of pieces) {
      p.vy += 0.6 * devicePixelRatio;
      p.vx *= 0.985;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr;
      p.life++;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }
    if (pieces.length) requestAnimationFrame(tick);
    else {
      animating = false;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }

  if (!load()) newGame();
  else render();

  const savedPage = Number(sessionStorage.getItem(PAGE_KEY));
  goTo(savedPage >= 1 && savedPage <= 4 ? savedPage : 1);

  const fsBtn = $("fsBtn");
  const root = document.documentElement;
  if (root.requestFullscreen) {
    fsBtn.hidden = false;
    fsBtn.addEventListener("click", () => {
      if (document.fullscreenElement) document.exitFullscreen();
      else root.requestFullscreen().catch(() => {});
    });
  }
})();
