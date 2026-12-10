/**
 * 民眾版課堂互動情境測驗模組（8 題）
 * 涵蓋：緊急醫療救護法 14-2 條、手放腹部評估呼吸與瀕死式呼吸、DA-CPR 開擴音與高品質 CPR 速率深度、
 * 2025/2026 最新嬰兒 CPR 取消雙手指法改雙拇指環抱或單手掌根、2026 新版先背擊 5 次再腹壓 5 次、
 * 清醒嬰兒異物哽塞單手掌根胸壓、消防署「噴濕斷」與軀幹禁用止血帶／到院前不鬆開、不可用衛生紙止血。
 * 遵循 CONTRACT.md 介面契約：導出 mountQuizModule(containerEl, context)
 */

const QUIZ_QUESTIONS = [
  {
    id: 'q1-law',
    tag: 'CPR｜法律免責',
    scenario: '你在捷運站看見一位陌生長輩突然倒地失去意識，熱心上前實施民眾版 CPR 並使用 AED 電擊，最後仍不幸回天乏術。請問你在法律上是否需負民刑事責任？',
    options: [
      '沒有醫護或救護執照的民眾，不可對陌生人實施急救以免觸法',
      '不會，依《緊急醫療救護法》第 14-2 條適用緊急避難免責規定',
      '若壓胸過程中不小心壓斷肋骨，仍會構成過失傷害或民事賠償責任',
      '必須先找到家屬取得口頭或書面同意，才能享有緊急急救免責保護'
    ],
    answerIndex: 1,
    explanation:
      '依據《緊急醫療救護法》第 14-2 條：「救護人員以外之人，為免除他人生命之急迫危險，使用緊急救護設備或施予急救措施者，適用民法、刑法緊急避難免責之規定。」且壓胸造成肋軟骨斷裂屬常見情形，遠比不上放棄急救導致死亡，請民眾安心伸出援手。',
    source: '臺北市政府消防局 2026 基本救命術公版教材 第 6、8 頁'
  },
  {
    id: 'q2-agonal-abdomen',
    tag: 'CPR｜腹部評估呼吸與瀕死式呼吸',
    scenario: '發現家人倒在客廳叫喚輕拍皆無反應，你將手放在患者「腹部（肚子）」感受起伏並同時觀察胸腹，發現沒有正常規律起伏，只有每隔幾秒張口抽氣與微弱怪聲。此時應該怎麼做？',
    options: [
      '代表患者還有微弱自主呼吸，先擺成側躺並保暖等待救護車到場即可',
      '先找枕頭墊高患者頭部與肩部，讓喉嚨打直比較容易順暢呼吸',
      '極可能是瀕死式呼吸，視同無正常呼吸，應立刻開始持續胸外按壓',
      '先拍打背部並餵一點溫開水順氣，觀察三分鐘後再決定是否壓胸'
    ],
    answerIndex: 2,
    explanation:
      '評估呼吸時應將手放在患者「腹部（肚子）」感受上下起伏，並同時觀察胸腹是否正常規律起伏。約有 40% 的心臟驟停患者第一時間會出現「瀕死式呼吸（Agonal Breathing）」——表現為胸腹無正常起伏、張口抽氣、頻率異常緩慢或伴隨怪聲。凡是不確定有沒有正常呼吸，一律立刻開始持續壓胸！',
    source: '臺北市政府消防局 2026 基本救命術公版教材 第 16–17 頁'
  },
  {
    id: 'q3-dacpr-quality',
    tag: 'CPR｜DA-CPR 與高品質按壓',
    scenario: '獨自在家發現家人倒地無反應，關於撥打 119 啟動 DA-CPR（線上指導急救）與成人高品質胸外按壓標準，下列何者完全正確？',
    options: [
      '用市內電話講完掛斷再回去急救，每分鐘壓 60–80 下、深度 3 公分',
      '用自己手機打 119 開擴音邊壓胸，每分鐘 100–120 下、深 5–6 公分',
      '先上網查完整急救影片再開始，每分鐘壓 150 下以上且手掌不離胸回彈',
      '撥打 119 後站在門口引導救護車，等救護人員抵達再交給他們壓胸'
    ],
    answerIndex: 1,
    explanation:
      '撥打 119 時請直接用自己手機並按下「擴音」，119 執勤員會同步派車並全程線上指導壓胸。高品質民眾版 CPR 標準為：每分鐘 100–120 次（約每秒 2 下，建議搭配 110 BPM 節拍器練習）、深度 5–6 公分、每次壓胸完全回彈且莫中斷。',
    source: '臺北市政府消防局 2026 公版教材；內政部消防署 DA-CPR 指引'
  },
  {
    id: 'q4-infant-cpr-2026',
    tag: 'CPR｜2025/2026 最新嬰兒壓胸指引',
    scenario: '保母照顧 6 個月大的寶寶時，發現寶寶突然失去意識、輕拍腳掌無反應且手放腹部感受無正常呼吸。用手機開擴音打 119 後，依最新 2025/2026 指引應如何對嬰兒壓胸？',
    options: [
      '使用食指與中指的「雙手指法」，垂直按壓兩乳頭連線正下方約 4 公分',
      '首選「雙拇指環抱胸廓法」或「單手掌根按壓法」，深度約 4 公分',
      '雙手交疊以掌根全身力量垂直下壓，深度 5–6 公分才足以壓到心臟',
      '未滿 1 歲嬰兒骨骼過於脆弱，應改採拍打背部與腳底刺激直到 119 到場'
    ],
    answerIndex: 1,
    explanation:
      '最新 2025/2026 AHA 指引已正式取消嬰兒「雙手指（兩指法）」按壓，因雙手指法深度易不足且容易疲勞。平躺進行嬰兒 CPR 時，首選「雙拇指環抱胸廓法」，若單人無法環抱時則改用「單手掌根按壓法」，按壓兩乳頭連線中點正下方胸骨約胸廓厚度 1/3（約 4 公分）、每分鐘 100–120 次。',
    source: '2025/2026 AHA 最新民眾版嬰兒急救指引'
  },
  {
    id: 'q5-choking-2026',
    tag: '哽塞｜2026 新版成人重度哽塞',
    scenario: '餐廳用餐時，鄰桌成年客人突然雙手掐住脖子、臉色發紫、完全說不出話也咳不出聲音（重度哽塞）。確認他點頭表示噎到並先撥打 119 後，依 2026 公版教材應立即如何處置？',
    options: [
      '先讓患者大口喝溫開水或吃一口白飯，協助把卡住的食物順勢沖下食道',
      '先站在身後連續腹部快速推壓 5 次，若沒吐出再換成背部拍擊 5 次',
      '先背部拍擊 5 次（兩肩胛骨間），再腹部快速推壓 5 次交替重複',
      '立刻請患者平躺地面並張開嘴巴，直接用手指伸入喉嚨深處挖出食物'
    ],
    answerIndex: 2,
    explanation:
      '2026 基本救命術公版教材強調：成人與 1 歲以上兒童發生意識清楚的重度異物哽塞時，先撥打 119，接著採「先 5 次背部拍擊（患者前傾、拍擊兩肩胛骨之間）→ 再 5 次腹部快速推壓（弓箭步、拳眼置於肚臍稍上方向內向上推擠）」交替重複，直到異物排除或患者失去意識。',
    source: '臺北市政府消防局 2026 基本救命術公版教材 第 32–38 頁'
  },
  {
    id: 'q6-infant-choking',
    tag: '哽塞｜1 歲以下清醒嬰兒最新指引',
    scenario: '8 個月大的寶寶吃副食品時突然臉色發紫、哭不出聲音、呼吸困難（意識清醒但重度哽塞）。請人撥打 119 後，依最新 2025/2026 指引應如何處置？',
    options: [
      '從背後抱起寶寶站在身前，以拳眼在肚臍上方快速向內向上推擠 5 次',
      '俯臥拍背 5 次後翻身仰臥，以食指和中指（雙手指法）胸壓 5 次交替',
      '將寶寶雙腳抓起倒吊輕輕抖動，同時用手指伸進喉嚨深處把食物掏出來',
      '俯臥拍背 5 次，再翻身仰臥以「單手掌根」胸壓 5 次交替並目視口腔'
    ],
    answerIndex: 3,
    explanation:
      '1 歲以下嬰兒嚴禁做成人腹部推壓，且最新 2025/2026 指引已取消雙手指法！意識清醒嬰兒抱於前臂時僅有一手空閒，應採「背部拍擊 5 次＋單手掌根按壓兩乳頭連線正下方胸骨 5 次」交替並目視檢查口腔（僅移除清楚可見異物）。若嬰兒失去意識平放堅硬地面轉為 CPR，才改用雙拇指環抱（首選）或單手掌根。',
    source: '臺北市政府消防局公版教材；2025/2026 最新嬰兒急救指引'
  },
  {
    id: 'q7-bleeding-psd-tourniquet',
    tag: '止血｜消防署「噴、濕、斷」與止血帶部位',
    scenario: '車禍現場一名傷患的「鼠蹊部（大腿根部）」鮮血不斷噴湧、褲子瞬間濕透且地面積起血泊。關於消防署大出血辨識與止血處置，何者正確？',
    options: [
      '符合「噴、濕、斷」危及生命警訊，應立刻於鼠蹊部上方綁上止血帶並每 15 分鐘放鬆一次',
      '符合「噴、濕、斷」警訊；但止血帶僅限四肢，鼠蹊部須持續強力直接加壓至 119 接手',
      '只要傷患意識還算清醒就代表失血量不多，先以彈繃輕微覆蓋等待救護車到場即可',
      '先將傷患雙腿高高抬起並局部冰敷降溫，同時幫傷口沖洗雙氧水清潔消毒'
    ],
    answerIndex: 1,
    explanation:
      '內政部消防署以「噴（動脈噴射或湧出）、濕（衣物濕透或地面血泊）、斷（肢體斷裂或加壓無效）」辨識危及生命大出血。止血帶僅適用「四肢」大出血，且一旦綁上止血，送達醫院前絕對不可自行鬆開或定時放鬆；脖子、鼠蹊部（大腿根部）、胸腹部等軀幹連接處不可用止血帶，必須持續強力直接加壓直到 119 接手！',
    source: '內政部消防署全民止血教材；臺北市政府消防局 2026 公版教材 第 48–51 頁'
  },
  {
    id: 'q8-bleeding-tissue',
    tag: '止血｜靜脈直接加壓與敷料選擇',
    scenario: '民眾在廚房不慎割傷前臂，暗紅色血液穩定流出（靜脈出血），旁邊有紗布、乾淨毛巾與一包抽取式衛生紙。關於直接加壓止血的觀念，何者正確？',
    options: [
      '先拿厚厚一疊衛生紙用力按住傷口最能吸血，濕掉就立刻撕下換新的衛生紙',
      '首選紗布或乾淨布料持續加壓 5–10 分鐘，濕透時直接疊加新紗布切勿移除',
      '先用清水大量沖洗傷口並塗抹厚層藥膏，再貼上大型透氣防水 OK 繃即可',
      '無論是否有疑似骨折，都應立刻將受傷手臂舉過頭頂並綁上止血帶徹底阻斷'
    ],
    answerIndex: 1,
    explanation:
      '靜脈直接加壓止血首選醫療紗布，次選乾淨衣物或布料，持續用力加壓 5–10 分鐘；不可使用衛生紙（遇血易破裂碎裂殘留傷口影響後續處置）。若第一塊紗布濕透請直接疊加新紗布切勿移除，且須確認「沒有骨折」才可抬高患肢輔助（抬高時切勿中斷直接加壓）。',
    source: '臺北市政府消防局 2026 基本救命術公版教材 第 46–47 頁'
  }
];

function getScoreBadge(score, total) {
  const pct = Math.round((score / total) * 100);
  if (score === total) {
    return {
      icon: '🏆',
      tier: '金牌急救先鋒',
      tone: 'success',
      pct,
      message: '滿分過關！你已完全掌握民眾版 CPR+AED、最新嬰兒急救指引、2026 新版異物哽塞與消防署「噴濕斷」止血關鍵，歡迎進一步加入「急救先鋒」守護身邊生命！'
    };
  }
  if (score >= 6) {
    return {
      icon: '🥈',
      tier: '準急救守護者',
      tone: 'info',
      pct,
      message: '表現非常優秀！多數核心急救觀念都已到位，建議回頭複習答錯題目的解析細節，讓救命動作更精準。'
    };
  }
  if (score >= 4) {
    return {
      icon: '🥉',
      tier: '急救進階學員',
      tone: 'warning',
      pct,
      message: '已經建立基礎概念囉！建議再瀏覽一次三大單元的重點口訣與圖解，接著按「重新測驗」挑戰滿分！'
    };
  }
  return {
    icon: '📘',
    tier: '急救新手起步中',
    tone: 'danger',
    pct,
    message: '沒關係，這正是上課練習的意義！建議先快速複習三大單元的紅色警戒提示，再重新挑戰一次 8 題情境測驗。'
  };
}

function defaultEscapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function fallbackLightDismissDialog(dialogEl) {
  if (!dialogEl || dialogEl.dataset.lightDismissBound === 'true') return;
  dialogEl.dataset.lightDismissBound = 'true';
  dialogEl.addEventListener('click', (e) => {
    if (e.target === dialogEl) dialogEl.close();
  });
}

export function mountQuizModule(containerEl, context = {}) {
  if (!containerEl) return;
  const esc = typeof context.escapeHtml === 'function' ? context.escapeHtml : defaultEscapeHtml;
  const setupDialog = typeof context.setupLightDismissDialog === 'function' ? context.setupLightDismissDialog : fallbackLightDismissDialog;

  const questions = QUIZ_QUESTIONS;

  const state = {
    mode: 'single', // 'single' 課堂逐題模式 | 'all' 全覽複習模式
    currentIndex: 0,
    answers: new Array(questions.length).fill(null),
    confirmReset: false
  };

  let resetConfirmTimer = null;

  const clearConfirmReset = () => {
    state.confirmReset = false;
    if (resetConfirmTimer) {
      window.clearTimeout(resetConfirmTimer);
      resetConfirmTimer = null;
    }
  };

  const LETTERS = ['A', 'B', 'C', 'D'];

  const getStats = () => {
    let answered = 0;
    let correct = 0;
    state.answers.forEach((ans, idx) => {
      if (ans !== null) {
        answered += 1;
        if (ans === questions[idx].answerIndex) correct += 1;
      }
    });
    return { answered, correct, total: questions.length };
  };

  const renderQuestionCard = (q, qIndex, allDone) => {
    const picked = state.answers[qIndex];
    const isAnswered = picked !== null;
    const isCorrect = isAnswered && picked === q.answerIndex;

    return `
      <article class="fa-quiz-card" data-question-index="${qIndex}">
        <div class="fa-quiz-meta">
          <span class="fa-badge fa-badge--secondary">第 ${qIndex + 1} / ${questions.length} 題</span>
          <span class="fa-chip">${esc(q.tag)}</span>
        </div>
        <h3 class="fa-quiz-question">${esc(q.scenario)}</h3>

        <div class="fa-quiz-options" role="group" aria-label="第 ${qIndex + 1} 題作答選項">
          ${q.options
            .map((opt, optIdx) => {
              let cls = 'fa-quiz-option';
              let statusMark = '';
              if (isAnswered) {
                if (optIdx === q.answerIndex) {
                  cls += ' is-correct';
                  statusMark = '<span class="fa-opt-status" aria-label="正確答案">✔ 正確答案</span>';
                } else if (optIdx === picked) {
                  cls += ' is-wrong';
                  statusMark = '<span class="fa-opt-status" aria-label="你的錯誤選項">✕ 你的作答</span>';
                } else {
                  cls += ' is-dimmed';
                }
              }
              return `
                <button
                  type="button"
                  class="${cls}"
                  data-q-index="${qIndex}"
                  data-opt-index="${optIdx}"
                  aria-pressed="${picked === optIdx ? 'true' : 'false'}"
                  ${isAnswered ? 'disabled' : ''}
                >
                  <span class="fa-opt-letter" aria-hidden="true">${LETTERS[optIdx] || optIdx + 1}</span>
                  <span class="fa-opt-text">${esc(opt)}</span>
                  ${statusMark}
                </button>
              `;
            })
            .join('')}
        </div>

        ${
          isAnswered
            ? `
          <div class="fa-quiz-feedback ${isCorrect ? 'is-correct' : 'is-wrong'}" role="status" aria-live="polite">
            <div class="fa-quiz-feedback-head">
              <strong>${isCorrect ? '✔ 答對了！觀念非常正確' : `✕ 答錯囉！正確答案為（${LETTERS[q.answerIndex]}）`}</strong>
              <span class="fa-quiz-source">出處：${esc(q.source)}</span>
            </div>
            <p>${esc(q.explanation)}</p>
            ${
              allDone && (state.mode === 'single' || qIndex === questions.length - 1)
                ? `<div class="fa-quiz-finish-cta fa-mt-sm">
                    <button type="button" class="fa-btn fa-btn--primary" data-quiz-action="open-badge-dialog">
                      🏆 查看我的完訓徽章
                    </button>
                  </div>`
                : ''
            }
          </div>
        `
            : ''
        }
      </article>
    `;
  };

  const renderResultBanner = (stats) => {
    const badge = getScoreBadge(stats.correct, stats.total);
    return `
      <section class="fa-quiz-summary fa-quiz-summary--${esc(badge.tone)}" aria-live="polite">
        <div class="fa-quiz-badge-icon" aria-hidden="true">${badge.icon}</div>
        <div class="fa-quiz-summary-body">
          <div class="fa-quiz-summary-top">
            <span class="fa-badge fa-badge--${esc(badge.tone)}">測驗完成徽章</span>
            <strong class="fa-quiz-tier">${esc(badge.tier)}</strong>
          </div>
          <div class="fa-quiz-score-line">
            得分：<strong>${stats.correct} / ${stats.total} 題</strong>（正確率 ${badge.pct}%）
          </div>
          <p>${esc(badge.message)}</p>
          <div class="fa-quiz-summary-actions">
            <button type="button" class="fa-btn fa-btn--primary" data-quiz-action="open-badge-dialog">
              🏆 查看我的完訓徽章
            </button>
            <button type="button" class="fa-btn fa-btn--outline" data-quiz-action="reset-direct">
              ↺ 重新測驗（8 題）
            </button>
          </div>
        </div>
      </section>
    `;
  };

  const render = (scrollToFeedbackQIdx = null) => {
    const stats = getStats();
    const progressPct = Math.round((stats.answered / stats.total) * 100);
    const allDone = stats.answered === stats.total;
    const badge = getScoreBadge(stats.correct, stats.total);

    containerEl.innerHTML = `
      <div class="fa-unit fa-unit--quiz">
        <section class="fa-block slide-section" data-slide-id="quiz-main" data-slide-title="測驗｜課堂互動情境選擇題（8 題）" aria-labelledby="quiz-heading-1">
          <header class="fa-unit-header">
            <div class="fa-unit-eyebrow">INTERACTIVE QUIZ · 課堂即時驗收</div>
            <h2 id="quiz-heading-1" class="fa-unit-title">民眾版課堂互動情境測驗（8 題）</h2>
            <p class="fa-unit-subtitle">涵蓋法律免責、腹部評估呼吸與瀕死式呼吸、DA-CPR、最新嬰兒取消雙手指法、2026 新版異物哽塞與消防署「噴濕斷」止血辨識。</p>
          </header>

          <div class="fa-quiz-toolbar">
            <div class="fa-quiz-progress-box">
              <div class="fa-quiz-progress-labels">
                <span>作答進度：<strong>${stats.answered} / ${stats.total}</strong> 題</span>
                <span>目前答對：<strong>${stats.correct}</strong> 題</span>
              </div>
              <div class="fa-progress-track" role="progressbar" aria-valuenow="${progressPct}" aria-valuemin="0" aria-valuemax="100" aria-label="情境測驗作答進度">
                <div class="fa-progress-fill" style="width: ${progressPct}%"></div>
              </div>
            </div>

            <div class="fa-quiz-controls">
              <div class="fa-mode-switch" role="group" aria-label="測驗檢視模式切換">
                <button
                  type="button"
                  class="fa-btn ${state.mode === 'single' ? 'fa-btn--primary' : 'fa-btn--outline'}"
                  data-quiz-mode="single"
                  aria-pressed="${state.mode === 'single' ? 'true' : 'false'}"
                >
                  逐題課堂模式
                </button>
                <button
                  type="button"
                  class="fa-btn ${state.mode === 'all' ? 'fa-btn--primary' : 'fa-btn--outline'}"
                  data-quiz-mode="all"
                  aria-pressed="${state.mode === 'all' ? 'true' : 'false'}"
                >
                  8 題全覽模式
                </button>
              </div>
              <button
                type="button"
                class="fa-btn ${state.confirmReset ? 'fa-btn--confirm-reset' : 'fa-btn--outline'}"
                data-quiz-action="reset"
                aria-live="polite"
              >
                ${state.confirmReset ? '⚠️ 再按一次確認重測' : '↺ 重新測驗'}
              </button>
            </div>
          </div>

          ${
            state.mode === 'single'
              ? `
            <nav class="fa-quiz-dots" aria-label="題號快速跳轉">
              ${questions
                .map((_, idx) => {
                  const ans = state.answers[idx];
                  let dotCls = 'fa-quiz-dot';
                  if (idx === state.currentIndex) dotCls += ' is-current';
                  if (ans !== null) dotCls += ans === questions[idx].answerIndex ? ' is-correct' : ' is-wrong';
                  return `
                    <button
                      type="button"
                      class="${dotCls}"
                      data-jump-index="${idx}"
                      aria-label="跳至第 ${idx + 1} 題${ans !== null ? (ans === questions[idx].answerIndex ? '（已答對）' : '（已答錯）') : '（未作答）'}"
                      aria-current="${idx === state.currentIndex ? 'step' : 'false'}"
                    >
                      ${idx + 1}
                    </button>
                  `;
                })
                .join('')}
            </nav>

            ${renderQuestionCard(questions[state.currentIndex], state.currentIndex, allDone)}

            <div class="fa-quiz-nav-row">
              <button
                type="button"
                class="fa-btn fa-btn--outline"
                data-quiz-action="prev"
                ${state.currentIndex === 0 ? 'disabled' : ''}
              >
                ← 上一題
              </button>
              <span class="fa-quiz-step-label">第 ${state.currentIndex + 1} 題／共 ${questions.length} 題</span>
              <button
                type="button"
                class="fa-btn fa-btn--primary"
                data-quiz-action="next"
                ${state.currentIndex === questions.length - 1 ? 'disabled' : ''}
              >
                下一題 →
              </button>
            </div>
          `
              : `
            <div class="fa-quiz-all-list">
              ${questions.map((q, idx) => renderQuestionCard(q, idx, allDone)).join('')}
            </div>
          `
          }

          ${allDone ? renderResultBanner(stats) : ''}
        </section>

        <dialog class="fa-quiz-dialog" closedby="any" aria-label="課堂情境測驗成績徽章">
          <div class="fa-quiz-dialog-inner">
            <div class="fa-quiz-dialog-badge" aria-hidden="true">${badge.icon}</div>
            <span class="fa-badge fa-badge--${esc(badge.tone)}">急救宣導課堂完訓徽章</span>
            <h3 class="fa-quiz-dialog-title">${esc(badge.tier)}</h3>
            <p class="fa-quiz-dialog-score">
              本次答對 <strong>${stats.correct} / ${stats.total}</strong> 題（${badge.pct}%）
            </p>
            <p class="fa-quiz-dialog-msg">${esc(badge.message)}</p>
            <div class="fa-quiz-dialog-actions">
              <button type="button" class="fa-btn fa-btn--primary" data-quiz-action="reset-close">
                ↺ 再挑戰一次
              </button>
              <button type="button" class="fa-btn fa-btn--outline" data-quiz-action="close-dialog">
                關閉視窗
              </button>
            </div>
          </div>
        </dialog>
      </div>
    `;

    bindEvents();

    if (typeof scrollToFeedbackQIdx === 'number') {
      const feedbackEl = containerEl.querySelector(
        `[data-question-index="${scrollToFeedbackQIdx}"] .fa-quiz-feedback`
      );
      if (feedbackEl && typeof feedbackEl.scrollIntoView === 'function') {
        window.requestAnimationFrame(() => {
          feedbackEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        });
      }
    }
  };

  const doReset = () => {
    clearConfirmReset();
    state.answers = new Array(questions.length).fill(null);
    state.currentIndex = 0;
    render();
  };

  const bindEvents = () => {
    const dialog = containerEl.querySelector('dialog.fa-quiz-dialog');
    if (dialog) setupDialog(dialog);

    containerEl.querySelectorAll('.fa-quiz-option').forEach((btn) => {
      btn.addEventListener('click', () => {
        const qIdx = Number(btn.dataset.qIndex);
        const optIdx = Number(btn.dataset.optIndex);
        if (state.answers[qIdx] !== null) return;
        clearConfirmReset();
        state.answers[qIdx] = optIdx;
        // 答完第 8 題不再 0 毫秒強制彈窗遮蓋詳解，先平滑捲動呈現該題即時解析與完訓徽章按鈕
        render(qIdx);
      });
    });

    containerEl.querySelectorAll('[data-quiz-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextMode = btn.dataset.quizMode;
        if (nextMode === 'single' || nextMode === 'all') {
          clearConfirmReset();
          state.mode = nextMode;
          render();
        }
      });
    });

    containerEl.querySelectorAll('[data-jump-index]').forEach((btn) => {
      btn.addEventListener('click', () => {
        clearConfirmReset();
        state.currentIndex = Number(btn.dataset.jumpIndex);
        render();
      });
    });

    containerEl.querySelector('[data-quiz-action="prev"]')?.addEventListener('click', () => {
      if (state.currentIndex > 0) {
        clearConfirmReset();
        state.currentIndex -= 1;
        render();
      }
    });

    containerEl.querySelector('[data-quiz-action="next"]')?.addEventListener('click', () => {
      if (state.currentIndex < questions.length - 1) {
        clearConfirmReset();
        state.currentIndex += 1;
        render();
      }
    });

    // 工具列重測按鈕：已作答但未全部完成時採兩段確認防手機誤觸
    containerEl.querySelector('[data-quiz-action="reset"]')?.addEventListener('click', () => {
      const stats = getStats();
      if (stats.answered > 0 && stats.answered < stats.total && !state.confirmReset) {
        state.confirmReset = true;
        render();
        resetConfirmTimer = window.setTimeout(() => {
          if (state.confirmReset) {
            state.confirmReset = false;
            render();
          }
        }, 4000);
        return;
      }
      doReset();
    });

    containerEl.querySelectorAll('[data-quiz-action="reset-direct"]').forEach((btn) => {
      btn.addEventListener('click', doReset);
    });

    containerEl.querySelectorAll('[data-quiz-action="open-badge-dialog"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const dlg = containerEl.querySelector('dialog.fa-quiz-dialog');
        if (dlg && typeof dlg.showModal === 'function') dlg.showModal();
      });
    });

    containerEl.querySelector('[data-quiz-action="close-dialog"]')?.addEventListener('click', () => {
      dialog?.close();
    });

    containerEl.querySelector('[data-quiz-action="reset-close"]')?.addEventListener('click', () => {
      dialog?.close();
      doReset();
    });
  };

  render();
}
