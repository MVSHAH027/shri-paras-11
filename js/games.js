// Game 1 (Kids: Virtue Catch) & Game 2 (Elders: Peaceful Sacred Match)
(function () {
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  /* =========================================================
     GAME 1 — KIDS: VIRTUE CATCH (સદ્ગુણ પકડો)
  ========================================================= */
  const KidsGame = {
    active: false,
    speed: 'easy',
    score: 0,
    caught: 0,
    combo: 0,
    hearts: 5,
    timeLeft: 45,
    tokens: [],
    nextTokenId: 1,
    rafId: null,
    lastFrame: 0,
    spawnTimer: 0,
    secTimer: 0,
    best: 0,
    finished: false,
    toast: null,
    toastTimeout: null,
    arenaEl: null,

    init() {
      try {
        this.best = parseInt(localStorage.getItem('pd_kids_best') || '0', 10) || 0;
      } catch (e) {}
    },

    getLang() {
      return window.AppState ? window.AppState.lang : 'gu';
    },

    setSpeed(sp) {
      this.speed = sp;
      if (window.AppAudio) window.AppAudio.click();
      this.renderChrome();
    },

    render(container) {
      this.init();
      const t = window.APP_DATA.ui.kids;
      const lang = this.getLang();

      container.innerHTML = `
        <div class="section-head">
          <h2>${t.heading[lang]}</h2>
          <p class="section-sub">${t.sub[lang]}</p>
        </div>

        <div class="kids-card glass-card">
          <div class="kids-toolbar">
            <div class="speed-toggle" role="group" aria-label="Speed">
              <button class="pill-btn ${this.speed === 'easy' ? 'active' : ''}" id="kids-speed-easy" type="button">${t.speedEasy[lang]}</button>
              <button class="pill-btn ${this.speed === 'fun' ? 'active' : ''}" id="kids-speed-fun" type="button">${t.speedFun[lang]}</button>
            </div>
            <div class="kids-stats">
              <span class="stat-chip stat-gold">⭐ <b id="kids-score">${this.score}</b></span>
              <span class="stat-chip stat-teal">⏱ <b id="kids-time">${this.timeLeft}s</b></span>
              <span class="stat-chip stat-rose" id="kids-hearts" aria-label="${t.hearts[lang]}">${'🪷'.repeat(Math.max(0, this.hearts))}${'<span class="heart-lost">○</span>'.repeat(Math.max(0, 5 - this.hearts))}</span>
            </div>
          </div>

          <div class="kids-legend">
            <span class="legend-good">✓ ${t.goodLegend[lang]}: 🕊️ 💚 ✨ 🙏</span>
            <span class="legend-bad">✗ ${t.badLegend[lang]}: 😠 🤑 🤥</span>
          </div>

          <div class="kids-arena" id="kids-arena" role="application" aria-label="${t.heading[lang]}">
            <div class="kids-sky-decor" aria-hidden="true">
              <span class="cloud c1">☁️</span>
              <span class="cloud c2">☁️</span>
              <span class="sun-glow"></span>
              <div class="arena-water"></div>
            </div>
            <div class="kids-toast" id="kids-toast" aria-live="polite"></div>
            <div class="kids-tokens-layer" id="kids-tokens-layer"></div>

            ${this.active ? '' : this.buildOverlayHTML(t, lang)}
          </div>
        </div>
      `;

      this.arenaEl = container.querySelector('#kids-arena');
      this.tokensLayer = container.querySelector('#kids-tokens-layer');
      this.toastEl = container.querySelector('#kids-toast');

      container.querySelector('#kids-speed-easy').addEventListener('click', () => this.setSpeed('easy'));
      container.querySelector('#kids-speed-fun').addEventListener('click', () => this.setSpeed('fun'));

      const startBtn = container.querySelector('#kids-start-btn');
      if (startBtn) startBtn.addEventListener('click', () => this.start());

      // Re-mount active tokens if user toggled language mid-game
      if (this.active) {
        this.tokens.forEach((tk) => this.mountTokenDOM(tk));
      }
    },

    buildOverlayHTML(t, lang) {
      if (this.finished) {
        return `
          <div class="kids-overlay">
            <div class="kids-overlay-box">
              <div class="over-emoji">🌟🪷🌟</div>
              <h3>${t.overTitle[lang]}</h3>
              <div class="over-metrics">
                <div><span>${t.score[lang]}</span><b>${this.score}</b></div>
                <div><span>${t.caughtLabel[lang]}</span><b>${this.caught}</b></div>
                <div><span>${t.bestLabel[lang]}</span><b>${this.best}</b></div>
              </div>
              <p class="over-story">${t.overStory[lang]}</p>
              <button class="btn btn-primary btn-lg" id="kids-start-btn" type="button">🔄 ${t.playAgain[lang]}</button>
            </div>
          </div>
        `;
      }
      return `
        <div class="kids-overlay">
          <div class="kids-overlay-box">
            <div class="over-emoji">🕊️ ✨ 🪷</div>
            <div class="sample-bubbles">
              <span class="mini-bubble good">🕊️ ${t.virtues[0][lang]}</span>
              <span class="mini-bubble good">🙏 ${t.virtues[3][lang]}</span>
              <span class="mini-bubble bad">😠 ${t.vices[0][lang]}</span>
            </div>
            <p class="over-story">${t.sub[lang]}</p>
            <button class="btn btn-primary btn-lg" id="kids-start-btn" type="button">▶ ${t.startBtn[lang]}</button>
          </div>
        </div>
      `;
    },

    renderChrome() {
      const el = document.getElementById('view-kids');
      if (!el || el.hidden) return;
      const t = window.APP_DATA.ui.kids;
      const lang = this.getLang();
      const easyBtn = el.querySelector('#kids-speed-easy');
      const funBtn = el.querySelector('#kids-speed-fun');
      if (easyBtn) easyBtn.classList.toggle('active', this.speed === 'easy');
      if (funBtn) funBtn.classList.toggle('active', this.speed === 'fun');
      const sc = el.querySelector('#kids-score');
      const tm = el.querySelector('#kids-time');
      const ht = el.querySelector('#kids-hearts');
      if (sc) sc.textContent = String(this.score);
      if (tm) tm.textContent = `${Math.max(0, Math.ceil(this.timeLeft))}s`;
      if (ht) {
        ht.innerHTML = '🪷'.repeat(Math.max(0, this.hearts)) + '<span class="heart-lost">○</span>'.repeat(Math.max(0, 5 - this.hearts));
      }
      // Update language inside active tokens if needed
      this.tokens.forEach((tk) => {
        if (tk.el) {
          const lbl = tk.el.querySelector('.tok-label');
          if (lbl) lbl.textContent = tk.item[lang];
        }
      });
    },

    start() {
      this.stopLoop();
      this.active = true;
      this.finished = false;
      this.score = 0;
      this.caught = 0;
      this.combo = 0;
      this.hearts = 5;
      this.timeLeft = 45;
      this.tokens = [];
      this.spawnTimer = 0.25;
      this.secTimer = 0;
      if (window.AppAudio) window.AppAudio.click();

      const view = document.getElementById('view-kids');
      if (view) this.render(view);

      this.lastFrame = performance.now();
      this.spawnToken();
      this.rafId = requestAnimationFrame((ts) => this.loop(ts));
    },

    stop() {
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      if (this.toastTimeout) {
        clearTimeout(this.toastTimeout);
        this.toastTimeout = null;
      }
    },

    stopLoop() {
      this.stop();
    },

    pauseIfHidden() {
      if (this.active) {
        this.stop();
        this.active = false;
      }
    },

    spawnToken() {
      if (!this.arenaEl || !this.tokensLayer) return;
      const t = window.APP_DATA.ui.kids;
      const isGood = Math.random() < 0.72;
      const pool = isGood ? t.virtues : t.vices;
      const item = pool[Math.floor(Math.random() * pool.length)];

      const arenaW = this.arenaEl.clientWidth || 340;
      const bubbleW = arenaW < 420 ? 84 : 96;
      const minX = 8;
      const maxX = Math.max(minX + 10, arenaW - bubbleW - 8);
      // Avoid immediate overlap with the most recently spawned token
      let x = minX + Math.random() * (maxX - minX);
      if (this.tokens.length > 0) {
        const last = this.tokens[this.tokens.length - 1];
        if (Math.abs(x - last.x) < bubbleW * 0.85) {
          x = (last.x + (maxX - minX) * 0.5) % Math.max(1, maxX);
          if (x < minX) x = minX;
        }
      }

      const arenaH = this.arenaEl.clientHeight || 360;
      const baseSpeed = this.speed === 'easy' ? 48 : 74;
      const vy = baseSpeed + Math.random() * (this.speed === 'easy' ? 18 : 28);

      const tk = {
        id: this.nextTokenId++,
        isGood,
        item,
        x,
        y: arenaH + 12,
        vy,
        swayAmp: 6 + Math.random() * 10,
        swayPhase: Math.random() * Math.PI * 2,
        popped: false,
        el: null
      };
      this.tokens.push(tk);
      this.mountTokenDOM(tk);
    },

    mountTokenDOM(tk) {
      if (!this.tokensLayer) return;
      const lang = this.getLang();
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `virtue-token ${tk.isGood ? 'tok-good' : 'tok-bad'}`;
      btn.style.transform = `translate3d(${tk.x}px, ${tk.y}px, 0)`;
      btn.innerHTML = `<span class="tok-emoji">${tk.item.emoji}</span><span class="tok-label">${tk.item[lang]}</span>`;
      const handler = (ev) => {
        ev.preventDefault();
        this.tapToken(tk);
      };
      btn.addEventListener('pointerdown', handler);
      tk.el = btn;
      this.tokensLayer.appendChild(btn);
    },

    tapToken(tk) {
      if (!this.active || tk.popped) return;
      tk.popped = true;
      const t = window.APP_DATA.ui.kids;
      const lang = this.getLang();

      if (tk.isGood) {
        this.combo += 1;
        this.caught += 1;
        const bonus = this.combo >= 3 && this.combo % 3 === 0 ? 5 : 0;
        this.score += 10 + bonus;
        if (window.AppAudio) window.AppAudio.popGood();
        const phraseObj = t.tipGood[Math.floor(Math.random() * t.tipGood.length)];
        const msg = bonus ? `${phraseObj[lang]} (+${bonus} ${t.combo[lang]}!)` : phraseObj[lang];
        this.showToast(msg, 'good');
        this.spawnSparkle(tk.x + 40, tk.y + 30);
      } else {
        this.combo = 0;
        this.hearts -= 1;
        if (window.AppAudio) window.AppAudio.popBad();
        this.showToast(t.tipBad[lang], 'bad');
        if (this.arenaEl) {
          this.arenaEl.classList.remove('arena-shake');
          void this.arenaEl.offsetWidth;
          this.arenaEl.classList.add('arena-shake');
        }
      }

      if (tk.el) {
        tk.el.classList.add('tok-pop');
        setTimeout(() => tk.el && tk.el.remove(), 220);
      }

      this.renderChrome();
      if (this.hearts <= 0) {
        this.finish();
      }
    },

    spawnSparkle(x, y) {
      if (!this.tokensLayer) return;
      const sp = document.createElement('span');
      sp.className = 'kids-sparkle';
      sp.textContent = '✨';
      sp.style.left = `${x}px`;
      sp.style.top = `${y}px`;
      this.tokensLayer.appendChild(sp);
      setTimeout(() => sp.remove(), 550);
    },

    showToast(text, kind) {
      if (!this.toastEl) return;
      this.toastEl.textContent = text;
      this.toastEl.className = `kids-toast show ${kind}`;
      if (this.toastTimeout) clearTimeout(this.toastTimeout);
      this.toastTimeout = setTimeout(() => {
        if (this.toastEl) this.toastEl.classList.remove('show');
      }, 1600);
    },

    loop(ts) {
      if (!this.active) return;
      const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastFrame) / 1000));
      this.lastFrame = ts;

      this.timeLeft -= dt;
      if (this.timeLeft <= 0) {
        this.timeLeft = 0;
        this.finish();
        return;
      }

      this.spawnTimer -= dt;
      const interval = this.speed === 'easy' ? 1.25 : 0.85;
      if (this.spawnTimer <= 0) {
        if (this.tokens.length < 7) this.spawnToken();
        this.spawnTimer = interval;
      }

      for (let i = this.tokens.length - 1; i >= 0; i--) {
        const tk = this.tokens[i];
        if (tk.popped) {
          this.tokens.splice(i, 1);
          continue;
        }
        tk.y -= tk.vy * dt;
        tk.swayPhase += dt * 2.1;
        const dx = tk.x + Math.sin(tk.swayPhase) * tk.swayAmp;
        if (tk.el) {
          tk.el.style.transform = `translate3d(${dx}px, ${tk.y}px, 0)`;
        }
        if (tk.y < -100) {
          if (tk.el) tk.el.remove();
          this.tokens.splice(i, 1);
        }
      }

      this.secTimer += dt;
      if (this.secTimer >= 0.25) {
        this.secTimer = 0;
        this.renderChrome();
      }

      this.rafId = requestAnimationFrame((next) => this.loop(next));
    },

    finish() {
      this.stopLoop();
      this.active = false;
      this.finished = true;
      if (this.score > this.best) {
        this.best = this.score;
        try {
          localStorage.setItem('pd_kids_best', String(this.best));
        } catch (e) {}
      }
      if (window.AppAudio) window.AppAudio.celebrate();
      const view = document.getElementById('view-kids');
      if (view) this.render(view);
    }
  };

  /* =========================================================
     GAME 2 — ELDERS: PEACEFUL SACRED MATCH (શાંત સ્મરણ જોડી)
  ========================================================= */
  const EldersGame = {
    boardIndex: 0,
    cards: [],
    selectedIdx: null,
    matchedPairs: new Set(),
    turns: 0,
    lastNote: null,
    statusKind: 'info',
    hintPairId: null,
    largeText: false,
    quoteIndex: 0,
    mismatchLock: false,
    mismatchIndices: [],

    getLang() {
      return window.AppState ? window.AppState.lang : 'gu';
    },

    initBoard(idx) {
      this.boardIndex = idx;
      const pairs = window.APP_DATA.ui.elders.boards[idx];
      const deck = [];
      pairs.forEach((p, pairId) => {
        deck.push({ uid: `${pairId}_a`, pairId, side: 'a', textObj: p.a });
        deck.push({ uid: `${pairId}_b`, pairId, side: 'b', textObj: p.b });
      });
      this.cards = shuffle(deck);
      this.selectedIdx = null;
      this.matchedPairs = new Set();
      this.turns = 0;
      this.lastNote = null;
      this.statusKind = 'info';
      this.hintPairId = null;
      this.mismatchLock = false;
      this.mismatchIndices = [];
    },

    render(container) {
      if (this.cards.length === 0) this.initBoard(this.boardIndex);
      const t = window.APP_DATA.ui.elders;
      const lang = this.getLang();
      const totalPairs = window.APP_DATA.ui.elders.boards[this.boardIndex].length;
      const allDone = this.matchedPairs.size === totalPairs;
      const quote = t.reflections[this.quoteIndex % t.reflections.length];

      let noteHTML = `<p class="elder-status info">${t.tapPrompt[lang]}</p>`;
      if (allDone) {
        noteHTML = `
          <div class="elder-complete">
            <h3>${t.completeTitle[lang]}</h3>
            <p>${t.completeSub[lang]}</p>
            <button class="btn btn-primary" id="elder-next-board" type="button">${t.nextBoardBtn[lang]} →</button>
          </div>
        `;
      } else if (this.lastNote) {
        noteHTML = `<p class="elder-status ${this.statusKind}">${this.lastNote[lang]}</p>`;
      }

      container.innerHTML = `
        <div class="section-head">
          <h2>${t.heading[lang]}</h2>
          <p class="section-sub">${t.sub[lang]}</p>
        </div>

        <div class="elders-wrap ${this.largeText ? 'elder-large' : ''}">
          <div class="elders-card glass-card">
            <div class="elder-tabs" role="tablist">
              ${t.boardTabs.map((bt, idx) => `
                <button class="pill-btn ${idx === this.boardIndex ? 'active' : ''}" data-board="${idx}" type="button" role="tab" aria-selected="${idx === this.boardIndex}">
                  ${bt[lang]}
                </button>
              `).join('')}
            </div>

            <div class="elder-toolbar">
              <div class="elder-stats">
                <span class="stat-chip stat-teal">🪷 ${t.pairsLabel[lang]}: <b>${this.matchedPairs.size}/${totalPairs}</b></span>
                <span class="stat-chip stat-gold">${t.tapsLabel[lang]}: <b>${this.turns}</b></span>
              </div>
              <div class="elder-actions">
                <button class="pill-btn ${this.largeText ? 'active' : ''}" id="elder-font-btn" type="button">A+ ${t.fontBoost[lang]}</button>
                <button class="pill-btn" id="elder-hint-btn" type="button">💡 ${t.hintBtn[lang]}</button>
                <button class="pill-btn" id="elder-reset-btn" type="button">🔄 ${t.resetBtn[lang]}</button>
              </div>
            </div>

            <div class="elder-feedback-area" aria-live="polite">${noteHTML}</div>

            <div class="elder-grid">
              ${this.cards.map((c, idx) => {
                const isMatched = this.matchedPairs.has(c.pairId);
                const isSelected = this.selectedIdx === idx;
                const isHint = this.hintPairId === c.pairId && !isMatched;
                const isMismatch = this.mismatchIndices.includes(idx);
                const cls = [
                  'match-tile',
                  isMatched ? 'matched' : '',
                  isSelected ? 'selected' : '',
                  isHint ? 'hinted' : '',
                  isMismatch ? 'mismatch' : ''
                ].filter(Boolean).join(' ');
                return `
                  <button class="${cls}" type="button" data-idx="${idx}" ${isMatched ? 'disabled' : ''}>
                    <span class="tile-text">${c.textObj[lang]}</span>
                    ${isMatched ? '<span class="tile-check" aria-hidden="true">✓</span>' : ''}
                  </button>
                `;
              }).join('')}
            </div>
          </div>

          <div class="reflection-card glass-card">
            <div class="reflection-head">
              <span>🙏 ${t.quoteHeading[lang]}</span>
              <button class="pill-btn" id="elder-quote-btn" type="button">${t.nextQuoteBtn[lang]}</button>
            </div>
            <blockquote class="reflection-text">“${quote[lang]}”</blockquote>
          </div>
        </div>
      `;

      container.querySelectorAll('[data-board]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = parseInt(btn.getAttribute('data-board'), 10);
          if (window.AppAudio) window.AppAudio.click();
          this.initBoard(idx);
          this.render(container);
        });
      });

      container.querySelector('#elder-font-btn').addEventListener('click', () => {
        this.largeText = !this.largeText;
        if (window.AppAudio) window.AppAudio.click();
        this.render(container);
      });

      container.querySelector('#elder-hint-btn').addEventListener('click', () => {
        if (this.matchedPairs.size >= totalPairs) return;
        const unmatched = this.cards.find((c) => !this.matchedPairs.has(c.pairId));
        if (unmatched) {
          this.hintPairId = unmatched.pairId;
          if (window.AppAudio) window.AppAudio.flip();
          this.render(container);
        }
      });

      container.querySelector('#elder-reset-btn').addEventListener('click', () => {
        if (window.AppAudio) window.AppAudio.click();
        this.initBoard(this.boardIndex);
        this.render(container);
      });

      const nextBoard = container.querySelector('#elder-next-board');
      if (nextBoard) {
        nextBoard.addEventListener('click', () => {
          if (window.AppAudio) window.AppAudio.click();
          this.initBoard((this.boardIndex + 1) % t.boardTabs.length);
          this.render(container);
        });
      }

      container.querySelector('#elder-quote-btn').addEventListener('click', () => {
        this.quoteIndex = (this.quoteIndex + 1) % t.reflections.length;
        if (window.AppAudio) window.AppAudio.flip();
        this.render(container);
      });

      container.querySelectorAll('.match-tile').forEach((tile) => {
        tile.addEventListener('click', () => {
          const idx = parseInt(tile.getAttribute('data-idx'), 10);
          this.tapCard(idx, container);
        });
      });
    },

    tapCard(idx, container) {
      if (this.mismatchLock) return;
      const card = this.cards[idx];
      if (!card || this.matchedPairs.has(card.pairId)) return;

      if (this.selectedIdx === idx) {
        this.selectedIdx = null;
        if (window.AppAudio) window.AppAudio.flip();
        this.render(container);
        return;
      }

      if (this.selectedIdx === null) {
        this.selectedIdx = idx;
        this.hintPairId = null;
        if (window.AppAudio) window.AppAudio.flip();
        this.render(container);
        return;
      }

      const firstIdx = this.selectedIdx;
      const first = this.cards[firstIdx];
      this.turns += 1;

      if (first.pairId === card.pairId && first.uid !== card.uid) {
        this.matchedPairs.add(card.pairId);
        this.selectedIdx = null;
        this.hintPairId = null;
        const pairInfo = window.APP_DATA.ui.elders.boards[this.boardIndex][card.pairId];
        this.lastNote = pairInfo.note;
        this.statusKind = 'match';
        const totalPairs = window.APP_DATA.ui.elders.boards[this.boardIndex].length;
        if (this.matchedPairs.size === totalPairs) {
          if (window.AppAudio) window.AppAudio.celebrate();
        } else {
          if (window.AppAudio) window.AppAudio.match();
        }
        this.render(container);
      } else {
        this.mismatchLock = true;
        this.mismatchIndices = [firstIdx, idx];
        this.lastNote = window.APP_DATA.ui.elders.notMatch;
        this.statusKind = 'warn';
        if (window.AppAudio) window.AppAudio.wrong();
        this.render(container);
        setTimeout(() => {
          this.mismatchLock = false;
          this.mismatchIndices = [];
          this.selectedIdx = null;
          const el = document.getElementById('view-elders');
          if (el && !el.hidden) this.render(el);
        }, 780);
      }
    }
  };

  window.KidsGame = KidsGame;
  window.EldersGame = EldersGame;
})();
