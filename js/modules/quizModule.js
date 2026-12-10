/**
 * 民眾版課堂互動情境測驗模組（8 題）
 * 涵蓋：緊急醫療救護法 14-2 條、手放腹部評估呼吸與瀕死式呼吸、DA-CPR 開擴音與高品質 CPR 速率深度、
 * 2025/2026 最新嬰兒 CPR 取消雙手指法改雙拇指環抱或單手掌根、2026 新版先背擊 5 次再腹壓 5 次、
 * 嬰兒哽塞、消防署「噴濕斷」大出血辨識與軀幹不用止血帶、不可用衛生紙止血。
 * 遵循 CONTRACT.md 介面契約：導出 mountQuizModule(containerEl, context)
 */

const QUIZ_QUESTIONS = [
  {
    id: 'q1-law',
    tag: 'CPR｜法律免責',
    scenario: '你在捷運站看見一位陌生長輩突然倒地失去意識，你熱心上前實施民眾版 CPR 並使用 AED 電擊，但最後仍不幸回天乏術。請問你在法律上會因此負擔刑事或民事賠償責任嗎？',
    options: [
      '會，只要沒有醫護執照就不可幫陌生人急救',
      '不會，《緊急醫療救護法》第 14-2 條明文適用民刑法緊急避難免責規定',
      '只要有壓斷肋骨就一定會構成過失傷害罪',
      '必須先請家屬簽署同意書才能免責'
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
      '這代表還有自主呼吸，先擺成側躺姿勢等待救護車即可',
      '先拿枕頭墊高頭部，讓他比較好呼吸',
      '這極可能是「瀕死式呼吸」，視同無正常呼吸，立刻開始持續胸外按壓！',
      '趕快灌一點溫開水幫助順氣'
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
      '用市話講完掛斷再回來，以每分鐘 60–80 次、深度 2–3 公分慢慢壓',
      '立刻用自己手機撥打 119 並開啟「擴音」邊聽指導邊壓胸；速率每分鐘 100–120 次（每秒約 2 下）、深度 5–6 公分、完全回彈莫中斷',
      '先上網看教學影片 5 分鐘，再用每分鐘 150 次以上全力急壓且不要回彈',
      '等救護車抵達現場再開門，避免自己壓錯'
    ],
    answerIndex: 1,
    explanation:
      '撥打 119 時請直接用自己手機並按下「擴音」，119 執勤員會同步派車並全程線上指導壓胸。高品質民眾版 CPR 標準為：每分鐘 100–120 次（約每秒 2 下，建議搭配 110 BPM 節拍器練習）、深度 5–6 公分、每次壓胸完全回彈且莫中斷。',
    source: '臺北市政府消防局 2026 公版教材；內政部消防署 DA-CPR 指引'
  },
  {
    id: 'q4-infant-cpr-2026',
    tag: 'CPR｜2025/2026 最新嬰兒壓胸指引',
    scenario: '依據最新 2025/2026 AHA 急救指引，針對未滿 1 歲嬰兒實施胸外按壓時，已正式取消傳統「雙手指（兩指法）」，請問目前最新建議的嬰兒壓胸手法為何？',
    options: [
      '仍堅持使用食指與中指的「雙手指（兩指法）」按壓',
      '改採「雙拇指環抱胸廓法（首選）」，或於無法環抱時改用「單手掌根按壓法」，按壓兩乳頭連線正下方胸骨約 4 公分',
      '雙手交疊用成人全身力氣下壓 6 公分',
      '只能輕輕拍打背部，絕對不能按壓嬰兒胸骨'
    ],
    answerIndex: 1,
    explanation:
      '最新 2025/2026 AHA 指引已正式取消嬰兒「雙手指（兩指法）」按壓，因雙手指法深度易不足且容易疲勞。最新標準為優先使用「雙拇指環抱胸廓法（首選）」，若無法環抱時則改用「單手掌根按壓法」，位置為兩乳頭連線中點正下方胸骨，深度約胸廓 1/3（約 4 公分）、速率每分鐘 100–120 次。',
    source: '2025/2026 AHA 最新民眾版嬰兒急救指引'
  },
  {
    id: 'q5-choking-2026',
    tag: '哽塞｜2026 新版成人重度哽塞',
    scenario: '餐廳用餐時，鄰桌成年客人突然站起來雙手掐住脖子、臉色發紺、完全說不出話也咳不出聲音（重度哽塞）。確認他點頭表示噎到並先撥打 119 後，依據 2026 公版教材應立即如何處置？',
    options: [
      '讓患者大口喝水把食物沖下去',
      '直接拍背 1 下，不行就等待救護車到場',
      '先執行「背部拍擊 5 次」（兩肩胛骨之間），再執行「腹部快速推壓 5 次」（肚臍稍上方往後上方推擠），交替重複',
      '不斷大力搖晃患者肩膀'
    ],
    answerIndex: 2,
    explanation:
      '2026 基本救命術公版教材強調：成人與 1 歲以上兒童發生意識清楚的重度異物哽塞時，先撥打 119，接著採「先 5 次背部拍擊（患者前傾、拍擊兩肩胛骨之間）→ 再 5 次腹部快速推壓（弓箭步、拳眼置於肚臍稍上方向內向上推擠）」交替重複，直到異物排除或患者失去意識。',
    source: '臺北市政府消防局 2026 基本救命術公版教材 第 32–38 頁'
  },
  {
    id: 'q6-infant-choking',
    tag: '哽塞｜1 歲以下嬰兒哽塞最新指引',
    scenario: '8 個月大的小寶寶吃副食品時突然臉色發紫、哭不出聲音、呼吸困難（重度哽塞），請問下列哪一項急救方式才符合最新指引？',
    options: [
      '從背後抱起寶寶，直接做成人式「肚臍上方腹部推壓」',
      '抓起寶寶雙腳倒吊用力上下搖晃',
      '立即用手指直接伸進喉嚨深處盲目掏挖',
      '採「背部拍擊 5 次（俯臥頭低於胸）＋ 胸壓 5 次（仰臥以單手掌根或雙拇指按壓兩乳頭連線正下方胸骨）」交替，並目視檢查口腔可見異物'
    ],
    answerIndex: 3,
    explanation:
      '1 歲以下嬰兒腹腔器官極為脆弱，嚴禁做成人腹部推壓！且依最新指引已取消雙手指法，嬰兒重度哽塞應採「背擊 5 次＋以單手掌根或雙拇指胸壓 5 次」交替進行，每輪目視檢查口腔，僅移除清楚可見之固體異物，絕不可盲目伸手掏挖或倒吊搖晃。',
    source: '臺北市政府消防局公版教材；2025/2026 最新嬰兒急救指引'
  },
  {
    id: 'q7-bleeding-psd-tourniquet',
    tag: '止血｜消防署「噴、濕、斷」與止血帶部位',
    scenario: '事故現場如何依據消防署「噴、濕、斷」口訣辨識危及生命大出血？若傷患「鼠蹊部或頸部」出現嚴重出血，是否應該綁上止血帶？',
    options: [
      '只要有流血就一律先在傷口或脖子上綁止血帶',
      '「噴（動脈噴射湧出）、濕（衣物濕透或地面血泊）、斷（肢體斷裂或加壓無效）」皆屬危及生命大出血；止血帶僅適用「四肢」，鼠蹊部與頸部等軀幹連接處不可用止血帶，須持續強力直接加壓至 119 接手',
      '看到衣物濕透或地面血泊只要貼上 OK 繃等 119 到場即可',
      '肢體斷裂不需要止血，直接冰敷即可'
    ],
    answerIndex: 1,
    explanation:
      '內政部消防署以「噴（動脈噴射或持續湧出）、濕（衣物快速濕透或地面血泊）、斷（肢體斷裂或加壓無法止血）」三大口訣協助民眾秒懂危及生命大出血。止血帶「僅適用於四肢」無法控制的動脈大出血；脖子、鼠蹊部、胸腹部等非四肢／軀幹連接處不可使用止血帶，必須持續強力直接加壓直到 119 接手！',
    source: '內政部消防署全民止血教材；臺北市政府消防局 2026 公版教材 第 48–51 頁'
  },
  {
    id: 'q8-bleeding-tissue',
    tag: '止血｜靜脈直接加壓與敷料選擇',
    scenario: '民眾在廚房不慎割傷前臂，暗紅色血液穩定流出（靜脈出血），旁邊有紗布、乾淨毛巾與一包抽取式衛生紙。關於直接加壓止血的觀念，何者正確？',
    options: [
      '用一大疊衛生紙按在傷口上最吸血、最方便',
      '優先使用「紗布」或「乾淨衣物／布料」直接用力加壓 5–10 分鐘；不可使用衛生紙，且紗布濕透時應直接疊加新紗布切勿移除',
      '只要紗布濕了就立刻撕下來換新的，才能看清楚傷口',
      '不管有沒有骨折，一律先把傷患整隻手舉到最高'
    ],
    answerIndex: 1,
    explanation:
      '靜脈直接加壓止血首選醫療紗布，次選乾淨衣物或布料，持續用力加壓 5–10 分鐘；不建議使用衛生紙（遇血易破裂碎裂殘留傷口影響後續處置）。若第一塊紗布濕透請直接疊加新紗布切勿移除，且須確認「沒有骨折」才可抬高患肢輔助止血。',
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
    answers: new Array(questions.length).fill(null)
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

  const renderQuestionCard = (q, qIndex) => {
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
              查看專屬成績徽章視窗
            </button>
            <button type="button" class="fa-btn fa-btn--outline" data-quiz-action="reset">
              ↺ 重新測驗（8 題）
            </button>
          </div>
        </div>
      </section>
    `;
  };

  const render = () => {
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
              <button type="button" class="fa-btn fa-btn--outline" data-quiz-action="reset">
                ↺ 重新測驗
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

            ${renderQuestionCard(questions[state.currentIndex], state.currentIndex)}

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
              ${questions.map((q, idx) => renderQuestionCard(q, idx)).join('')}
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
  };

  const bindEvents = () => {
    const dialog = containerEl.querySelector('dialog.fa-quiz-dialog');
    if (dialog) setupDialog(dialog);

    containerEl.querySelectorAll('.fa-quiz-option').forEach((btn) => {
      btn.addEventListener('click', () => {
        const qIdx = Number(btn.dataset.qIndex);
        const optIdx = Number(btn.dataset.optIndex);
        if (state.answers[qIdx] !== null) return;
        state.answers[qIdx] = optIdx;
        const statsAfter = getStats();
        render();
        if (statsAfter.answered === statsAfter.total) {
          const newDialog = containerEl.querySelector('dialog.fa-quiz-dialog');
          if (newDialog && typeof newDialog.showModal === 'function') {
            newDialog.showModal();
          }
        }
      });
    });

    containerEl.querySelectorAll('[data-quiz-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextMode = btn.dataset.quizMode;
        if (nextMode === 'single' || nextMode === 'all') {
          state.mode = nextMode;
          render();
        }
      });
    });

    containerEl.querySelectorAll('[data-jump-index]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.currentIndex = Number(btn.dataset.jumpIndex);
        render();
      });
    });

    containerEl.querySelector('[data-quiz-action="prev"]')?.addEventListener('click', () => {
      if (state.currentIndex > 0) {
        state.currentIndex -= 1;
        render();
      }
    });

    containerEl.querySelector('[data-quiz-action="next"]')?.addEventListener('click', () => {
      if (state.currentIndex < questions.length - 1) {
        state.currentIndex += 1;
        render();
      }
    });

    containerEl.querySelectorAll('[data-quiz-action="reset"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.answers = new Array(questions.length).fill(null);
        state.currentIndex = 0;
        render();
      });
    });

    containerEl.querySelector('[data-quiz-action="open-badge-dialog"]')?.addEventListener('click', () => {
      const dlg = containerEl.querySelector('dialog.fa-quiz-dialog');
      if (dlg && typeof dlg.showModal === 'function') dlg.showModal();
    });

    containerEl.querySelector('[data-quiz-action="close-dialog"]')?.addEventListener('click', () => {
      dialog?.close();
    });

    containerEl.querySelector('[data-quiz-action="reset-close"]')?.addEventListener('click', () => {
      dialog?.close();
      state.answers = new Array(questions.length).fill(null);
      state.currentIndex = 0;
      render();
    });
  };

  render();
}
