// Main application controller — Multilingual routing & randomized quiz engine
(function () {
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function loadBest(key) {
    try {
      const v = localStorage.getItem(key);
      return v === null ? null : parseInt(v, 10);
    } catch (e) {
      return null;
    }
  }

  function saveBest(key, score) {
    try {
      const prev = loadBest(key);
      if (prev === null || score > prev) {
        localStorage.setItem(key, String(score));
      }
    } catch (e) {}
  }

  const FONT_MIN = 14;
  const FONT_MAX = 22;
  const FONT_STEP = 1;

  const State = {
    lang: 'gu', // Gujarati default!
    fontSize: 16,
    view: 'home', // 'home' | 'quiz' | 'kids' | 'elders'
    quiz: {
      activeBank: null, // 'v1' | 'v2' | null
      items: [],        // [{ questionObj, optOrder: [0,1,2,3], chosenPos: null|0..3 }]
      index: 0,
      score: 0,
      streak: 0,
      done: false,
      showReview: false
    }
  };

  try {
    const savedLang = localStorage.getItem('pd_lang');
    if (savedLang === 'gu' || savedLang === 'hi' || savedLang === 'en') {
      State.lang = savedLang;
    }
    const savedFont = parseInt(localStorage.getItem('pd_font_size') || '', 10);
    if (!Number.isNaN(savedFont) && savedFont >= FONT_MIN && savedFont <= FONT_MAX) {
      State.fontSize = savedFont;
    }
  } catch (e) {}

  function applyFontSize() {
    document.documentElement.style.fontSize = `${State.fontSize}px`;
    const decBtn = document.getElementById('font-dec');
    const incBtn = document.getElementById('font-inc');
    if (decBtn) decBtn.disabled = State.fontSize <= FONT_MIN;
    if (incBtn) incBtn.disabled = State.fontSize >= FONT_MAX;
  }

  function changeFontSize(delta) {
    const next = Math.max(FONT_MIN, Math.min(FONT_MAX, State.fontSize + delta));
    if (next === State.fontSize) return;
    State.fontSize = next;
    try {
      localStorage.setItem('pd_font_size', String(State.fontSize));
    } catch (e) {}
    if (window.AppAudio) window.AppAudio.click();
    applyFontSize();
  }

  window.AppState = State;

  function setLang(lang) {
    if (lang !== 'gu' && lang !== 'hi' && lang !== 'en') return;
    State.lang = lang;
    try {
      localStorage.setItem('pd_lang', lang);
    } catch (e) {}
    if (window.AppAudio) window.AppAudio.click();
    renderAll();
  }

  function go(view) {
    if (State.view === 'kids' && view !== 'kids' && window.KidsGame) {
      window.KidsGame.pauseIfHidden();
    }
    State.view = view;
    if (window.AppAudio) window.AppAudio.click();
    renderAll();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function startQuiz(bankId) {
    const rawBank = bankId === 'v1' ? window.QUIZ_BANK_1 : window.QUIZ_BANK_2;
    const mixed = shuffle(rawBank).map((qObj) => ({
      qObj,
      optOrder: shuffle([0, 1, 2, 3]),
      chosenPos: null
    }));
    State.quiz = {
      activeBank: bankId,
      items: mixed,
      index: 0,
      score: 0,
      streak: 0,
      done: false,
      showReview: false
    };
    State.view = 'quiz';
    if (window.AppAudio) window.AppAudio.click();
    renderAll();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function answerQuestion(pos) {
    const qz = State.quiz;
    const cur = qz.items[qz.index];
    if (!cur || cur.chosenPos !== null) return;
    cur.chosenPos = pos;
    const actualOptIndex = cur.optOrder[pos];
    const isRight = actualOptIndex === cur.qObj.ans;
    if (isRight) {
      qz.score += 1;
      qz.streak += 1;
      if (window.AppAudio) window.AppAudio.correct();
    } else {
      qz.streak = 0;
      if (window.AppAudio) window.AppAudio.wrong();
    }
    renderQuizView();
  }

  function nextQuestion() {
    const qz = State.quiz;
    if (qz.index + 1 >= qz.items.length) {
      qz.done = true;
      saveBest(`pd_best_${qz.activeBank}`, qz.score);
      if (window.AppAudio) window.AppAudio.celebrate();
    } else {
      qz.index += 1;
      if (window.AppAudio) window.AppAudio.click();
    }
    renderQuizView();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderHeaderAndNav() {
    const ui = window.APP_DATA.ui;
    const lang = State.lang;
    document.documentElement.lang = lang;
    document.title = ui.pageTitle[lang];

    document.getElementById('brand-title').textContent = ui.brandTitle[lang];
    document.getElementById('brand-sub').textContent = ui.brandSub[lang];

    document.querySelectorAll('.lang-btn').forEach((btn) => {
      const l = btn.getAttribute('data-lang');
      btn.classList.toggle('active', l === lang);
      btn.setAttribute('aria-pressed', l === lang ? 'true' : 'false');
    });

    const muteBtn = document.getElementById('sound-toggle');
    if (muteBtn && window.AppAudio) {
      const m = window.AppAudio.isMuted();
      muteBtn.textContent = m ? '🔇' : '🔊';
      muteBtn.setAttribute('aria-label', m ? 'Unmute sound' : 'Mute sound');
    }

    document.querySelectorAll('[data-nav]').forEach((btn) => {
      const target = btn.getAttribute('data-nav');
      btn.classList.toggle('active', target === State.view);
      const lbl = btn.querySelector('.nav-label');
      if (lbl) lbl.textContent = ui.nav[target][lang];
    });

    applyFontSize();
  }

  function renderHomeView() {
    const el = document.getElementById('view-home');
    const ui = window.APP_DATA.ui;
    const lang = State.lang;

    const videoCards = window.APP_DATA.videos.map((v, idx) => `
      <article class="video-card glass-card">
        <div class="video-thumb-wrap">
          <img src="${v.cover}" alt="${v.title[lang]}" class="video-thumb" loading="${idx === 0 ? 'eager' : 'lazy'}" />
          <span class="video-badge">${v.badge[lang]}</span>
        </div>
        <div class="video-body">
          <h3>${v.title[lang]}</h3>
          <p class="video-brief">${v.brief[lang]}</p>
          <div class="highlight-row">
            ${v.highlights[lang].map((h) => `<span class="hl-chip">${h}</span>`).join('')}
          </div>
          <div class="video-actions">
            <a class="btn btn-yt" href="${v.url}" target="_blank" rel="noopener noreferrer">
              <svg class="yt-icon" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2C0 8.1 0 12 0 12s0 3.9.5 5.8a3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1c.5-1.9.5-5.8.5-5.8s0-3.9-.5-5.8ZM9.6 15.6V8.4l6.2 3.6-6.2 3.6Z"/></svg>
              <span>${ui.videosSection.watchBtn[lang]} ↗</span>
            </a>
            <button class="btn btn-outline" type="button" data-start-quiz="${v.id}">
              <span>📝 ${ui.videosSection.quizBtn[lang]}</span>
            </button>
          </div>
        </div>
      </article>
    `).join('');

    el.innerHTML = `
      <section class="hero-card">
        <div class="hero-petals" aria-hidden="true">
          <span>🪷</span><span>✨</span><span>🌸</span>
        </div>
        <div class="hero-kicker">${ui.hero.kicker[lang]}</div>
        <h1>${ui.hero.title[lang]}</h1>
        <p class="hero-sub">${ui.hero.subtitle[lang]}</p>
        <div class="hero-ctas">
          <button class="btn btn-gold btn-lg" type="button" data-jump="quiz">📝 ${ui.hero.ctaQuiz[lang]}</button>
          <button class="btn btn-light btn-lg" type="button" data-jump="kids">🌟 ${ui.hero.ctaKids[lang]}</button>
          <button class="btn btn-light btn-lg" type="button" data-jump="elders">🪷 ${ui.hero.ctaElders[lang]}</button>
        </div>
      </section>

      <section class="block-section">
        <div class="section-head">
          <h2>${ui.videosSection.heading[lang]}</h2>
          <p class="section-sub">${ui.videosSection.sub[lang]} · <span class="source-note">${ui.videosSection.sourceNote[lang]}</span></p>
        </div>
        <div class="video-grid">${videoCards}</div>
      </section>

      <section class="block-section">
        <div class="section-head">
          <h2>${ui.exploreSection.heading[lang]}</h2>
        </div>
        <div class="play-grid">
          <div class="play-card play-kids" role="button" tabindex="0" data-jump="kids">
            <div class="play-icon">🕊️</div>
            <div>
              <h3>${ui.exploreSection.kidsCardTitle[lang]}</h3>
              <p>${ui.exploreSection.kidsCardSub[lang]}</p>
            </div>
            <span class="play-go">${ui.exploreSection.openBtn[lang]} →</span>
          </div>
          <div class="play-card play-elders" role="button" tabindex="0" data-jump="elders">
            <div class="play-icon">🪷</div>
            <div>
              <h3>${ui.exploreSection.eldersCardTitle[lang]}</h3>
              <p>${ui.exploreSection.eldersCardSub[lang]}</p>
            </div>
            <span class="play-go">${ui.exploreSection.openBtn[lang]} →</span>
          </div>
        </div>
      </section>
    `;

    el.querySelectorAll('[data-jump]').forEach((node) => {
      node.addEventListener('click', () => go(node.getAttribute('data-jump')));
      if (node.getAttribute('role') === 'button') {
        node.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            go(node.getAttribute('data-jump'));
          }
        });
      }
    });

    el.querySelectorAll('[data-start-quiz]').forEach((btn) => {
      btn.addEventListener('click', () => startQuiz(btn.getAttribute('data-start-quiz')));
    });
  }

  function renderQuizView() {
    const el = document.getElementById('view-quiz');
    const ui = window.APP_DATA.ui.quiz;
    const lang = State.lang;
    const qz = State.quiz;

    // 1. Selector view
    if (!qz.activeBank) {
      const b1 = loadBest('pd_best_v1');
      const b2 = loadBest('pd_best_v2');
      el.innerHTML = `
        <div class="section-head">
          <h2>${ui.heading[lang]}</h2>
          <p class="section-sub">${ui.sub[lang]}</p>
        </div>
        <div class="quiz-picker-grid">
          <div class="picker-card glass-card picker-v1">
            <img src="images/video1_cover.jpg" alt="${ui.pickV1Sub[lang]}" class="picker-img" />
            <div class="picker-body">
              <h3>${ui.pickV1[lang]}</h3>
              <p class="picker-sub">${ui.pickV1Sub[lang]}</p>
              <div class="picker-meta">
                <span>${ui.totalLabel[lang]}</span>
                <span class="best-badge">${b1 !== null ? `${ui.bestPrefix[lang]} ${b1}/30` : ui.notPlayed[lang]}</span>
              </div>
              <button class="btn btn-primary btn-block btn-lg" type="button" data-pick="v1">${ui.startFresh[lang]} →</button>
            </div>
          </div>

          <div class="picker-card glass-card picker-v2">
            <img src="images/video2_cover.jpg" alt="${ui.pickV2Sub[lang]}" class="picker-img" />
            <div class="picker-body">
              <h3>${ui.pickV2[lang]}</h3>
              <p class="picker-sub">${ui.pickV2Sub[lang]}</p>
              <div class="picker-meta">
                <span>${ui.totalLabel[lang]}</span>
                <span class="best-badge">${b2 !== null ? `${ui.bestPrefix[lang]} ${b2}/30` : ui.notPlayed[lang]}</span>
              </div>
              <button class="btn btn-teal btn-block btn-lg" type="button" data-pick="v2">${ui.startFresh[lang]} →</button>
            </div>
          </div>
        </div>
      `;
      el.querySelectorAll('[data-pick]').forEach((b) => {
        b.addEventListener('click', () => startQuiz(b.getAttribute('data-pick')));
      });
      return;
    }

    // 2. Results view
    if (qz.done) {
      const total = qz.items.length;
      const wrongCount = total - qz.score;
      const pct = Math.round((qz.score / total) * 100);
      let praise = ui.msgLow[lang];
      let medal = '🌱';
      if (qz.score === total) {
        praise = ui.allCorrectMsg[lang];
        medal = '👑';
      } else if (pct >= 80) {
        praise = ui.msgHigh[lang];
        medal = '🏆';
      } else if (pct >= 50) {
        praise = ui.msgMid[lang];
        medal = '🪷';
      }

      const missed = qz.items.filter((it) => it.optOrder[it.chosenPos] !== it.qObj.ans);
      const reviewHTML = qz.showReview && missed.length > 0 ? `
        <div class="review-list">
          ${missed.map((it) => {
            const userIdx = it.optOrder[it.chosenPos];
            const ansIdx = it.qObj.ans;
            return `
              <div class="review-item glass-card">
                <p class="review-q">${it.qObj.q[lang]}</p>
                <p class="review-wrong">✗ ${ui.yourAnsLabel[lang]} ${it.qObj.opts[lang][userIdx]}</p>
                <p class="review-right">✓ ${ui.correctAnsLabel[lang]} ${it.qObj.opts[lang][ansIdx]}</p>
                <p class="review-exp">${it.qObj.exp[lang]}</p>
              </div>
            `;
          }).join('')}
        </div>
      ` : '';

      el.innerHTML = `
        <div class="result-card glass-card">
          <div class="result-medal">${medal}</div>
          <h2>${ui.resultTitle[lang]}</h2>
          <p class="result-sub">${qz.activeBank === 'v1' ? ui.pickV1Sub[lang] : ui.pickV2Sub[lang]}</p>

          <div class="result-ring-wrap">
            <div class="result-score-big">${qz.score}<span>/${total}</span></div>
          </div>

          <div class="result-metrics">
            <div class="rm-box rm-green"><span>${ui.rightLabel[lang]}</span><b>${qz.score}</b></div>
            <div class="rm-box rm-rose"><span>${ui.wrongLabel[lang]}</span><b>${wrongCount}</b></div>
            <div class="rm-box rm-gold"><span>${ui.accuracyLabel[lang]}</span><b>${pct}%</b></div>
          </div>

          <p class="result-praise">${praise}</p>

          <div class="result-actions">
            <button class="btn btn-primary btn-lg" id="qz-retry" type="button">🔄 ${ui.retryBtn[lang]}</button>
            ${missed.length > 0 ? `<button class="btn btn-outline btn-lg" id="qz-review" type="button">${qz.showReview ? ui.hideReviewBtn[lang] : `📖 ${ui.reviewBtn[lang]} (${missed.length})`}</button>` : ''}
            <button class="btn btn-subtle" id="qz-switch" type="button">${ui.exitBtn[lang]}</button>
          </div>
        </div>
        ${reviewHTML}
      `;

      el.querySelector('#qz-retry').addEventListener('click', () => startQuiz(qz.activeBank));
      el.querySelector('#qz-switch').addEventListener('click', () => {
        qz.activeBank = null;
        if (window.AppAudio) window.AppAudio.click();
        renderQuizView();
      });
      const revBtn = el.querySelector('#qz-review');
      if (revBtn) {
        revBtn.addEventListener('click', () => {
          qz.showReview = !qz.showReview;
          if (window.AppAudio) window.AppAudio.click();
          renderQuizView();
        });
      }
      return;
    }

    // 3. Active question view — strictly ZERO category/difficulty labels!
    const cur = qz.items[qz.index];
    const total = qz.items.length;
    const answered = cur.chosenPos !== null;
    const chosenActual = answered ? cur.optOrder[cur.chosenPos] : null;
    const isCorrect = answered && chosenActual === cur.qObj.ans;
    const pct = Math.round(((qz.index + (answered ? 1 : 0)) / total) * 100);
    const letters = ['A', 'B', 'C', 'D'];

    const optsHTML = cur.optOrder.map((origIdx, pos) => {
      const classes = ['opt-btn'];
      let stateIcon = '';
      if (answered) {
        if (origIdx === cur.qObj.ans) {
          classes.push('opt-correct');
          stateIcon = '✓';
        } else if (pos === cur.chosenPos) {
          classes.push('opt-wrong');
          stateIcon = '✗';
        } else {
          classes.push('opt-dim');
        }
      }
      return `
        <button type="button" class="${classes.join(' ')}" data-pos="${pos}" ${answered ? 'disabled' : ''}>
          <span class="opt-letter">${letters[pos]}</span>
          <span class="opt-text">${cur.qObj.opts[lang][origIdx]}</span>
          ${stateIcon ? `<span class="opt-icon" aria-hidden="true">${stateIcon}</span>` : ''}
        </button>
      `;
    }).join('');

    const feedbackHTML = answered ? `
      <div class="feedback-box ${isCorrect ? 'fb-good' : 'fb-bad'}" role="status" aria-live="polite">
        <div class="fb-head">${isCorrect ? ui.correctTitle[lang] : ui.wrongTitle[lang]}</div>
        ${isCorrect ? '' : `<div class="fb-correct-line"><b>${ui.correctAnsLabel[lang]}</b> ${cur.qObj.opts[lang][cur.qObj.ans]}</div>`}
        <p class="fb-exp">${cur.qObj.exp[lang]}</p>
        <button class="btn btn-primary btn-lg btn-block" id="qz-next" type="button">
          ${qz.index + 1 >= total ? ui.finishBtn[lang] : ui.nextBtn[lang]} →
        </button>
      </div>
    ` : '';

    el.innerHTML = `
      <div class="quiz-topbar">
        <button class="pill-btn" id="qz-back" type="button">← ${ui.exitBtn[lang]}</button>
        <div class="quiz-counters">
          <span class="stat-chip stat-teal">${ui.scoreLabel[lang]}: <b>${qz.score}</b></span>
          <span class="stat-chip stat-gold">🔥 ${ui.streakLabel[lang]}: <b>${qz.streak}</b></span>
        </div>
      </div>

      <div class="progress-wrap">
        <div class="progress-meta">
          <span>${ui.qProgress[lang]} <b>${qz.index + 1}</b> / ${total}</span>
          <span>${pct}%</span>
        </div>
        <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
      </div>

      <article class="question-card glass-card">
        <h2 class="q-text">${cur.qObj.q[lang]}</h2>
        <div class="options-list">${optsHTML}</div>
        ${feedbackHTML}
      </article>
    `;

    el.querySelector('#qz-back').addEventListener('click', () => {
      qz.activeBank = null;
      if (window.AppAudio) window.AppAudio.click();
      renderQuizView();
    });

    if (!answered) {
      el.querySelectorAll('.opt-btn').forEach((btn) => {
        btn.addEventListener('click', () => answerQuestion(parseInt(btn.getAttribute('data-pos'), 10)));
      });
    } else {
      el.querySelector('#qz-next').addEventListener('click', nextQuestion);
    }
  }

  function renderAll() {
    renderHeaderAndNav();

    const views = ['home', 'quiz', 'kids', 'elders'];
    views.forEach((v) => {
      const node = document.getElementById(`view-${v}`);
      if (node) node.hidden = v !== State.view;
    });

    if (State.view === 'home') renderHomeView();
    else if (State.view === 'quiz') renderQuizView();
    else if (State.view === 'kids' && window.KidsGame) window.KidsGame.render(document.getElementById('view-kids'));
    else if (State.view === 'elders' && window.EldersGame) window.EldersGame.render(document.getElementById('view-elders'));
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.lang-btn').forEach((btn) => {
      btn.addEventListener('click', () => setLang(btn.getAttribute('data-lang')));
    });

    document.querySelectorAll('[data-nav]').forEach((btn) => {
      btn.addEventListener('click', () => go(btn.getAttribute('data-nav')));
    });

    document.getElementById('brand-home').addEventListener('click', () => go('home'));

    document.getElementById('font-dec').addEventListener('click', () => changeFontSize(-FONT_STEP));
    document.getElementById('font-inc').addEventListener('click', () => changeFontSize(FONT_STEP));

    document.getElementById('sound-toggle').addEventListener('click', () => {
      if (window.AppAudio) window.AppAudio.toggleMute();
      renderHeaderAndNav();
    });

    renderAll();
  });
})();
