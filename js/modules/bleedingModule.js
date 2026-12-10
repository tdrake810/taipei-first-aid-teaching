/**
 * 單元三：民眾版創傷大出血控制與包紮止血（韌性台灣・消防署「噴濕斷」口訣・2026 公版教材整合）
 * 資料來源：臺北市政府消防局《1150107 韌性台灣，從一雙手開始》、臺北市政府消防局 2026 基本救命術公版教材、內政部消防署全民止血教材
 * 遵循 CONTRACT.md 介面契約：導出 mountBleedingModule(containerEl, context)
 */

const DEFAULT_BLEEDING_DATA = {
  unitTitle: '單元三：民眾版創傷大出血控制與包紮止血',
  unitSubtitle: '韌性台灣，從一雙手開始——嚴重出血 2–6 分鐘致命，等救護車來不及，現場第一雙手決定生死',
  sources: [
    '臺北市政府消防局《1150107 韌性台灣，從一雙手開始》',
    '臺北市政府消防局 2026 基本救命術公版教材（第 43–52 頁）',
    '內政部消防署「噴、濕、斷」大出血辨識宣導教材'
  ],
  timeRace: [
    {
      badge: '生死時速',
      time: '2–4 分鐘',
      title: '嚴重動脈大出血快速失血休克',
      desc: '嚴重外傷動脈大出血在 2–4 分鐘內即可能進入失血性休克，2–6 分鐘內恐危及生命。',
      tone: 'danger'
    },
    {
      badge: '救護空窗',
      time: '平均 6–8 分鐘',
      title: '救護車抵達現場平均時間',
      desc: '救護車平均需 6–8 分鐘才能抵達現場；單純等待 119 到場往往錯失黃金止血時機，唯有現場自救互救能守住生命防線。',
      tone: 'info'
    },
    {
      badge: '創傷第一優先',
      time: '優先順位 #1',
      title: '立即控制明顯可見的大出血',
      desc: '創傷現場第一優先即是「儘快設法控制住明顯可見的大出血」，阻止失血休克就能大幅提升傷患存活率。',
      tone: 'warning'
    }
  ],
  safety: {
    title: '環境安全、自身防護與血液傳染正確觀念',
    points: [
      '急救前先確認現場環境安全（留意二次車禍、危險物、玻璃碎片等危害）。',
      '常見血液與體液傳染疾病（B 肝、C 肝、愛滋病）主要透過不安全性行為、共用針頭與針扎傳染；完整皮膚單純接觸不會傳染。',
      '若自身手部「剛好有傷口」，建議不要直接徒手碰觸傷患血液（可指導傷患自壓或隔著乾淨布料／塑膠袋施壓）。',
      '即使手上沒有傷口，施救時能配戴「防水手套」保護仍是最理想的防護措施。'
    ]
  },
  penShiDuan: [
    {
      char: '噴',
      title: '動脈噴射或持續湧出',
      desc: '鮮紅色血液隨著心跳節律一陣一陣噴湧而出，或血流如注、無法自行減緩。'
    },
    {
      char: '濕',
      title: '衣物快速濕透或地面血泊',
      desc: '傷患衣物在短時間內大片浸透，或地面積聚明顯大量亮紅色鮮血（血泊）。'
    },
    {
      char: '斷',
      title: '肢體斷裂或加壓無法止血',
      desc: '手臂或腿部發生截肢斷裂，或已經以敷料／彈繃加壓仍無效、血液持續滲透湧出。'
    }
  ],
  vessels: [
    {
      type: '動脈出血',
      color: '鮮紅色',
      flow: '隨脈搏節律噴湧、流速快',
      pressure: '位置較深、血管內壓力極高',
      action: '單純徒手加壓難控制；四肢動脈大出血優先使用「止血帶」',
      tone: 'danger'
    },
    {
      type: '靜脈出血',
      color: '暗紅色',
      flow: '血流較慢、呈穩定流出（不隨脈搏噴湧）',
      pressure: '血管內壓力中低',
      action: '直接以紗布或乾淨布料強力加壓 5–10 分鐘即可有效控制',
      tone: 'info'
    },
    {
      type: '微血管出血',
      color: '淺紅至鮮紅滲血',
      flow: '點狀慢慢滲出（如擦傷）',
      pressure: '壓力低',
      action: '清潔後直接輕壓包紮即可止血',
      tone: 'success'
    }
  ],
  pressureFormula: {
    formula: '血管內外壓差 ＝ 血管內的壓力 − 血管外面的壓力',
    explanation:
      '能否止住出血的科學關鍵就是「壓差」：當外部施加的壓力大於血管內部血壓，就能閉合血管破口阻止失血！動脈血壓遠高於靜脈，因此四肢動脈大出血需要更強大且持續的機械壓力（止血帶）。'
  },
  slides: {
    penShiDuan: {
      src: 'assets/slides/bleeding-pen-shi-duan.png',
      title: '消防署危及生命大出血三大辨識口訣：「噴、濕、斷」',
      caption: '符合「噴（噴射湧出）、濕（衣物濕透或血泊）、斷（肢體斷裂或加壓無效）」任一徵象，立即啟動緊急止血！'
    },
    shock: {
      src: 'assets/slides/bleeding-shock.png',
      title: '認識失血程度、休克與致命黃金時間（5 公升／4 級進程）',
      caption: '成人總血量約 5 公升，依失血量分 4 級休克進程：失血達 30–40%（1500–2000 ml）即進入失償性休克、2–6 分鐘恐致命，務必在休克前立即止血！'
    },
    tourniquetSteps: {
      src: 'assets/slides/tourniquet-steps.png',
      title: '四肢動脈止血帶 4 步驟操作圖解（綁高綁緊）',
      caption: '近心端（靠近心臟這一側）綁高綁緊、避開關節與口袋物品、旋桿朝外旋緊至止血，固定後記錄時間交接 119，到院前絕不可自行鬆開！'
    },
    tourniquetTiming: {
      src: 'assets/slides/tourniquet-timing.png',
      title: '實證數據：休克前止血 90% vs 休克後 10% 存活率',
      caption: '臨床實證顯示：在休克發生前及早正確施打止血帶，存活率高達 90%；若等到休克後才使用，存活率驟降至 10%！'
    }
  },
  methods: {
    venous: {
      label: '靜脈出血：直接加壓止血',
      badge: '紗布優先・禁衛生紙・壓 5–10 分鐘',
      rules: [
        {
          title: '首選「紗布」，次選「乾淨衣物或布料」',
          desc: '優先使用醫療紗布直接覆蓋傷口加壓（建議家中醫藥箱常備紗布）；手邊沒有紗布時，可使用乾淨毛巾、衣物或布料替代。'
        },
        {
          title: '嚴禁使用「衛生紙」止血！',
          desc: '衛生紙浸血濕掉後極易破裂碎裂，紙屑會黏附殘留在傷口內部，大幅增加感染風險並影響醫院後續清創處置。'
        },
        {
          title: '持續用力直接加壓 5–10 分鐘',
          desc: '雙手垂直穩定對準出血點用力下壓至少 5–10 分鐘，直到出血明顯改善或 119 救護人員到達交接。'
        },
        {
          title: '紗布濕透「直接疊加・切勿移除」',
          desc: '若第一塊紗布已吸滿血濕潤，請直接將新的紗布疊加在上方繼續施壓；千萬不要把原本的紗布撕掉，以免扯落剛形成的凝血塊導致再度大出血！'
        },
        {
          title: '無骨折時可抬高患肢輔助止血',
          desc: '確認傷患沒有骨折時，可將出血肢體抬高高於心臟輔助止血（抬高僅作輔助，過程中切勿放鬆或中斷對傷口的直接加壓）；若疑似骨折則「絕對不可抬高」，以免加重傷害。'
        }
      ]
    },
    tourniquet: {
      label: '四肢動脈大出血：止血帶 4 步驟',
      badge: '僅限四肢・綁高綁緊',
      prepTips: [
        '綁高綁緊（High and Tight）：套於傷口上方之近心端（靠近心臟這一側）',
        '緊急時可直接綁在衣物上，爭取分秒',
        '務必「避開關節處」（手肘、膝蓋無法有效壓閉動脈）',
        '先移除患肢口袋內物品（手機、鑰匙等避免阻礙壓迫或壓傷）'
      ],
      steps: [
        {
          code: '步驟 1',
          title: '近心端（靠近心臟這一側）套上並「確實拉緊束帶」',
          desc: '找到傷口上方近心端（靠近心臟這一側、避開關節並清空口袋物品）套上止血帶，先將束帶用力拉到最緊貼合肢體——第一步束帶拉緊是有效止血的關鍵，不可只靠旋桿硬轉！'
        },
        {
          code: '步驟 2',
          title: '旋桿朝向肢體外側',
          desc: '確認止血帶旋桿（絞棒）朝向肢體外側放置，避免在搬運或移動傷患時勾絆或影響活動。'
        },
        {
          code: '步驟 3',
          title: '旋緊旋桿直到出血停止或明顯減緩',
          desc: '旋轉旋桿加壓，直到明顯可見的噴湧出血減緩或完全停止（過程中傷患會感到明顯疼痛屬正常現象，切勿因此放鬆）。'
        },
        {
          code: '步驟 4',
          title: '固定旋桿、記錄時間交接 119（到院前絕不可鬆開）',
          desc: '將旋桿穩固卡入固定槽、收妥剩餘束帶；若仍無法止血，可繼續旋緊或於更近心端（更靠近心臟處）加上第 2 條止血帶。止血帶綁上止血後，在送達醫院交由醫師處置前，絕對不可自行鬆開或定時放鬆，只需記錄時間並交接 119！'
        }
      ],
      noReleaseWarning:
        '止血帶綁上止血後，在送達醫院交由醫師處置前，絕對不可自行鬆開或定時放鬆，只需記錄時間並交接 119！',
      evidence: {
        pmid: 'PMID: 19106667',
        doi: 'DOI: 10.1097/SLA.0b013e31818842ba',
        journal: 'Kragh et al., Annals of Surgery（國際外科實證研究）',
        summary:
          '「止血時機，決定生死！」臨床實證研究顯示：在傷患發生休克「之前」及早正確施打止血帶，存活率高達 90%；若等到休克發生後才使用止血帶，存活率會驟降至 10%！'
      }
    },
    trunkBandage: {
      label: '非四肢／軀幹出血與彈繃三角巾包紮',
      badge: '軀幹禁用止血帶・持續加壓',
      trunkWarning:
        '軀幹與連接部位（脖子、鼠蹊部（大腿根部）、腋下、胸腹部）無法且「絕不可使用止血帶」！必須以紗布或乾淨布料持續強力直接加壓，絕不中斷直到 119 救護人員抵達接手。',
      bandaging: [
        {
          tool: '彈性繃帶（彈繃）',
          use: '適用於「非致命性出血」或「出血處已有效止血後」的持續加壓與敷料固定。纏繞時力道適中均勻，並留意末梢手指／腳趾有無發紫麻木。'
        },
        {
          tool: '三角巾',
          use: '適用於大面積創傷包紮、頭頸／軀幹敷料固定，或折疊作為手臂懸吊托帶，減少傷肢晃動與再出血。'
        },
        {
          tool: '止血帶 vs 包紮分工總結',
          use: '四肢致命動脈噴血 → 優先止血帶；靜脈與非四肢軀幹出血 → 持續強力直接加壓；輕中度或已止血傷口 → 彈繃與三角巾固定保護。'
        }
      ]
    }
  },
  video: {
    id: 'bleeding-official-video',
    title: '創傷初步評估與處置新知（加壓止血與止血帶操作）',
    description: '臺北市 2026 基本救命術公版教材第 52 頁 QR Code 指定課後複習影片（臺北 e 大數位學習網／臺北市政府消防局），完整示範創傷止血與止血帶操作。',
    sourceLabel: '臺北市政府臺北 e 大數位學習網／臺北市政府消防局',
    youtubeId: 'ztEZ9B298FY',
    youtubeUrl: 'https://www.youtube.com/watch?v=ztEZ9B298FY'
  }
};

function defaultEscapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function fallbackInitTabs(rootEl) {
  const tablists = rootEl.querySelectorAll('[role="tablist"]');
  tablists.forEach((tablist) => {
    if (tablist.dataset.tabsBound === 'true') return;
    tablist.dataset.tabsBound = 'true';
    const tabs = Array.from(tablist.querySelectorAll('[role="tab"]'));
    const activate = (targetTab, shouldFocus = false) => {
      tabs.forEach((tab) => {
        const isSelected = tab === targetTab;
        tab.setAttribute('aria-selected', String(isSelected));
        tab.tabIndex = isSelected ? 0 : -1;
        const panelId = tab.getAttribute('aria-controls');
        if (panelId) {
          const panel = rootEl.querySelector(`#${CSS.escape(panelId)}`);
          if (panel) panel.hidden = !isSelected;
        }
      });
      if (shouldFocus) targetTab.focus();
    };

    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => activate(tab, false));
      tab.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          activate(tabs[(index + 1) % tabs.length], true);
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          activate(tabs[(index - 1 + tabs.length) % tabs.length], true);
        } else if (e.key === 'Home') {
          e.preventDefault();
          activate(tabs[0], true);
        } else if (e.key === 'End') {
          e.preventDefault();
          activate(tabs[tabs.length - 1], true);
        }
      });
    });
  });
}

function fallbackLightDismissDialog(dialogEl) {
  if (!dialogEl || dialogEl.dataset.lightDismissBound === 'true') return;
  dialogEl.dataset.lightDismissBound = 'true';
  dialogEl.addEventListener('click', (e) => {
    if (e.target === dialogEl) dialogEl.close();
  });
}

function extractYoutubeId(urlOrId) {
  if (!urlOrId) return '';
  const str = String(urlOrId).trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(str)) return str;
  const match = str.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([a-zA-Z0-9_-]{11})/);
  return match ? match[1] : '';
}

// 僅允許臺北市政府消防局／臺北e大與內政部消防署之官方驗證影片
const ALLOWED_OFFICIAL_SOURCE_RE = /臺北|台北|內政部消防署|消防署|ztEZ9B298FY/i;

function isAllowedOfficialVideo(item) {
  if (!item || typeof item !== 'object') return false;
  const checkStr = `${item.title || ''} ${item.source || ''} ${item.channel || ''} ${item.youtubeId || ''} ${item.url || ''}`;
  return ALLOWED_OFFICIAL_SOURCE_RE.test(checkStr);
}

function resolveBleedingVideo(facts, fallbackVideo) {
  if (!facts || typeof facts !== 'object') return fallbackVideo;
  const pools = [];
  if (facts.bleeding?.video) pools.push(facts.bleeding.video);
  if (Array.isArray(facts.bleeding?.videos)) pools.push(...facts.bleeding.videos);
  if (Array.isArray(facts.videos)) pools.push(...facts.videos);
  if (facts.videos && typeof facts.videos === 'object' && !Array.isArray(facts.videos)) {
    Object.entries(facts.videos).forEach(([k, v]) => {
      if (v && typeof v === 'object') pools.push({ _key: k, ...v });
    });
  }
  if (Array.isArray(facts.officialVideos)) pools.push(...facts.officialVideos);

  const safePools = pools.filter(isAllowedOfficialVideo);
  const found =
    safePools.find((item) => extractYoutubeId(item.youtubeId || item.videoId || item.url || item.youtubeUrl) === 'ztEZ9B298FY') ||
    safePools.find((item) => {
      const hay = `${item._key || ''} ${item.id || ''} ${item.unit || ''} ${item.category || ''} ${item.title || ''}`.toLowerCase();
      return ['bleed', 'tourniquet', 'trauma', '止血', '創傷', '包紮'].some((k) => hay.includes(k));
    });

  if (!found) return fallbackVideo;
  const ytId = extractYoutubeId(found.youtubeId || found.videoId || found.url || found.youtubeUrl) || fallbackVideo.youtubeId;
  return {
    ...fallbackVideo,
    title: found.title || fallbackVideo.title,
    description: found.description || found.notes || fallbackVideo.description,
    sourceLabel: found.source || found.channel || found.org || fallbackVideo.sourceLabel,
    youtubeId: ytId,
    youtubeUrl: found.url || found.youtubeUrl || (ytId ? `https://www.youtube.com/watch?v=${ytId}` : fallbackVideo.youtubeUrl)
  };
}

function renderSplitFigure(slide, esc, badgeText = '') {
  return `
    <figure class="fa-split-figure">
      <button
        type="button"
        class="fa-figure-trigger"
        data-lightbox-src="${esc(slide.src)}"
        data-lightbox-title="${esc(slide.title)}"
        data-lightbox-caption="${esc(slide.caption)}"
        data-lightbox-alt="${esc(slide.title)}"
        data-src="${esc(slide.src)}"
        data-alt="${esc(slide.title)}"
        data-title="${esc(slide.title)}"
        data-caption="${esc(slide.caption)}"
        aria-label="點擊放大檢視：${esc(slide.title)}"
      >
        <img
          src="${esc(slide.src)}"
          alt="${esc(slide.title)}"
          loading="lazy"
          onerror="this.closest('figure').hidden=true"
        />
        ${badgeText ? `<span class="fa-img-badge">${esc(badgeText)}</span>` : ''}
        <span class="fa-zoom-hint">🔍 點擊放大</span>
      </button>
      <figcaption>
        <strong>${esc(slide.title)}</strong>
        <span>${esc(slide.caption)}</span>
      </figcaption>
    </figure>
  `;
}

function renderFallbackVideoPlayer(video, esc) {
  const wrap = document.createElement('div');
  wrap.className = 'fa-video-fallback';
  const ytId = extractYoutubeId(video.youtubeId || video.youtubeUrl);
  const watchUrl = video.youtubeUrl || (ytId ? `https://www.youtube.com/watch?v=${ytId}` : '#');

  wrap.innerHTML = `
    <div class="fa-video-header">
      <div>
        <span class="fa-badge fa-badge--info">${esc(video.sourceLabel)}</span>
        <h4 class="fa-video-title">${esc(video.title)}</h4>
      </div>
      <a class="fa-btn fa-btn--outline" href="${esc(watchUrl)}" target="_blank" rel="noopener noreferrer">
        前往官方影片觀看 ↗
      </a>
    </div>
    ${video.description ? `<p class="fa-video-desc">${esc(video.description)}</p>` : ''}
    ${
      ytId
        ? `<div class="fa-video-frame">
            <iframe
              src="https://www.youtube-nocookie.com/embed/${esc(ytId)}?rel=0"
              title="${esc(video.title)}"
              loading="lazy"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowfullscreen
            ></iframe>
          </div>`
        : `<div class="fa-video-placeholder">
            <p>可點擊下方按鈕開啟「臺北 e 大創傷初步評估與處置新知」及臺北市政府消防局官方止血帶操作教學影片。</p>
            <a class="fa-btn fa-btn--primary" href="${esc(watchUrl)}" target="_blank" rel="noopener noreferrer">
              觀看官方創傷止血教學影片 ↗
            </a>
          </div>`
    }
  `;
  return wrap;
}

function bindGalleryLightbox(rootEl, setupLightDismissDialog, context) {
  if (typeof context?.openLightbox === 'function') return;
  const dialog = rootEl.querySelector('dialog.fa-lightbox');
  if (!dialog) return;
  if (typeof setupLightDismissDialog === 'function') setupLightDismissDialog(dialog);
  else fallbackLightDismissDialog(dialog);

  const imgEl = dialog.querySelector('.fa-lightbox-img');
  const titleEl = dialog.querySelector('.fa-lightbox-title');
  const captionEl = dialog.querySelector('.fa-lightbox-caption');
  dialog.querySelector('.fa-lightbox-close')?.addEventListener('click', () => dialog.close());

  rootEl.querySelectorAll('.fa-figure-trigger').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (imgEl) {
        imgEl.src = btn.dataset.src || '';
        imgEl.alt = btn.dataset.alt || '';
      }
      if (titleEl) titleEl.textContent = btn.dataset.title || '';
      if (captionEl) captionEl.textContent = btn.dataset.caption || '';
      if (typeof dialog.showModal === 'function') dialog.showModal();
    });
  });
}

export function mountBleedingModule(containerEl, context = {}) {
  if (!containerEl) return;
  const esc = typeof context.escapeHtml === 'function' ? context.escapeHtml : defaultEscapeHtml;
  const initTabs = typeof context.initAccessibleTabs === 'function' ? context.initAccessibleTabs : fallbackInitTabs;
  const setupDialog = typeof context.setupLightDismissDialog === 'function' ? context.setupLightDismissDialog : fallbackLightDismissDialog;

  const data = DEFAULT_BLEEDING_DATA;
  const video = resolveBleedingVideo(context.facts, data.video);

  containerEl.innerHTML = `
    <div class="fa-unit fa-unit--bleeding">
      <!-- 區塊 1：韌性台灣黃金止血時間與自身防護 -->
      <section class="fa-block slide-section" data-slide-id="bleeding-golden" data-slide-title="止血｜黃金 2-6 分鐘與自身防護" aria-labelledby="bleeding-heading-1">
        <header class="fa-unit-header">
          <div class="fa-unit-eyebrow">UNIT 03 · 民眾版創傷控制出血與止血包紮</div>
          <h2 id="bleeding-heading-1" class="fa-unit-title">${esc(data.unitTitle)}</h2>
          <p class="fa-unit-subtitle">${esc(data.unitSubtitle)}</p>
          <div class="fa-source-chips">
            ${data.sources.map((s) => `<span class="fa-chip">教材依據：${esc(s)}</span>`).join('')}
          </div>
        </header>

        <div class="fa-grid fa-grid--3">
          ${data.timeRace
            .map(
              (item) => `
            <article class="fa-stat-card fa-stat-card--${esc(item.tone)}">
              <span class="fa-badge fa-badge--${esc(item.tone)}">${esc(item.badge)}</span>
              <div class="fa-stat-number">${esc(item.time)}</div>
              <h3 class="fa-stat-title">${esc(item.title)}</h3>
              <p class="fa-stat-desc">${esc(item.desc)}</p>
            </article>
          `
            )
            .join('')}
        </div>

        <article class="fa-alert-panel fa-alert-panel--secondary fa-mt-md">
          <span class="fa-badge fa-badge--info">安全第一・自我防護</span>
          <h3 class="fa-panel-title">${esc(data.safety.title)}</h3>
          <ul class="fa-check-list fa-check-list--info">
            ${data.safety.points.map((pt) => `<li>${esc(pt)}</li>`).join('')}
          </ul>
        </article>
      </section>

      <!-- 區塊 2：消防署「噴、濕、斷」大出血辨識 ＋ 血管比較與壓差原理（圖文並排） -->
      <section class="fa-block slide-section" data-slide-id="bleeding-signs" data-slide-title="止血｜消防署「噴、濕、斷」大出血辨識與壓差原理" aria-labelledby="bleeding-heading-2">
        <div class="fa-block-header">
          <span class="fa-kicker">內政部消防署大出血辨識核心口訣</span>
          <h3 id="bleeding-heading-2" class="fa-block-title">危及生命大出血辨識：「噴・濕・斷」三大警訊</h3>
          <p class="fa-block-lead">現場只要看到「噴、濕、斷」任一徵象，就是危及生命的嚴重出血，必須立刻止血！</p>
        </div>

        <div class="fa-media-split">
          <div class="fa-media-split-text">
            <div class="fa-psd-grid">
              ${data.penShiDuan
                .map(
                  (item) => `
                <article class="fa-psd-card">
                  <div class="fa-psd-char" aria-hidden="true">${esc(item.char)}</div>
                  <div class="fa-psd-body">
                    <h4 class="fa-psd-title">${esc(item.char)}｜${esc(item.title)}</h4>
                    <p class="fa-psd-desc">${esc(item.desc)}</p>
                  </div>
                </article>
              `
                )
                .join('')}
            </div>

            <div class="fa-formula-banner fa-mt-md" role="note">
              <span class="fa-badge fa-badge--warning">止血物理關鍵</span>
              <div class="fa-formula-eq">${esc(data.pressureFormula.formula)}</div>
              <p class="fa-formula-desc">${esc(data.pressureFormula.explanation)}</p>
            </div>
          </div>

          <div class="fa-media-split-visual fa-visual-stack">
            ${renderSplitFigure(data.slides.penShiDuan, esc, '消防署噴濕斷圖解')}
            ${renderSplitFigure(data.slides.shock, esc, '失血休克警訊')}
          </div>
        </div>

        <div class="fa-table-wrap fa-mt-md">
          <table class="fa-table">
            <caption class="fa-table-caption">
              <span>動脈、靜脈與微血管出血特徵及處置比較</span>
              <span class="fa-table-scroll-hint">📱 左右滑動查看完整對照</span>
            </caption>
            <thead>
              <tr>
                <th scope="col">出血類型</th>
                <th scope="col">血液顏色</th>
                <th scope="col">血流特徵</th>
                <th scope="col">血管壓力特性</th>
                <th scope="col">建議處置方式</th>
              </tr>
            </thead>
            <tbody>
              ${data.vessels
                .map(
                  (v) => `
                <tr>
                  <th scope="row">
                    <span class="fa-badge fa-badge--${esc(v.tone)}">${esc(v.type)}</span>
                  </th>
                  <td><strong>${esc(v.color)}</strong></td>
                  <td>${esc(v.flow)}</td>
                  <td>${esc(v.pressure)}</td>
                  <td>${esc(v.action)}</td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </section>

      <!-- 區塊 3：分部位止血處置切換分頁（止血帶 4 步驟圖文並排） -->
      <section class="fa-block slide-section" data-slide-id="bleeding-actions" data-slide-title="止血｜靜脈加壓、止血帶 4 步驟與軀幹包紮" aria-labelledby="bleeding-heading-3">
        <div class="fa-block-header">
          <span class="fa-kicker">民眾版實務止血技術</span>
          <h3 id="bleeding-heading-3" class="fa-block-title">依出血類型與部位選擇正確止血法</h3>
        </div>

        <div class="fa-tabs" data-tabs-group="bleeding-methods">
          <div class="fa-tablist" role="tablist" aria-label="止血處置方法切換">
            <button
              type="button"
              class="fa-tab"
              role="tab"
              id="bleeding-tab-venous"
              aria-selected="true"
              aria-controls="bleeding-panel-venous"
              tabindex="0"
            >
              靜脈加壓止血
            </button>
            <button
              type="button"
              class="fa-tab"
              role="tab"
              id="bleeding-tab-tourniquet"
              aria-selected="false"
              aria-controls="bleeding-panel-tourniquet"
              tabindex="-1"
            >
              四肢動脈止血帶（4 步驟）
            </button>
            <button
              type="button"
              class="fa-tab"
              role="tab"
              id="bleeding-tab-trunk"
              aria-selected="false"
              aria-controls="bleeding-panel-trunk"
              tabindex="-1"
            >
              非四肢軀幹加壓與包紮
            </button>
          </div>

          <!-- 分頁 1：靜脈加壓 -->
          <div class="fa-tabpanel" role="tabpanel" id="bleeding-panel-venous" aria-labelledby="bleeding-tab-venous">
            <div class="fa-age-head">
              <h4>${esc(data.methods.venous.label)}</h4>
              <span class="fa-badge fa-badge--info">${esc(data.methods.venous.badge)}</span>
            </div>
            <div class="fa-grid fa-grid--2 fa-mt-sm">
              ${data.methods.venous.rules
                .map(
                  (r, idx) => `
                <article class="fa-mini-card ${idx === 1 ? 'fa-mini-card--danger' : ''}">
                  <span class="fa-mini-num">要點 ${idx + 1}</span>
                  <h5>${esc(r.title)}</h5>
                  <p>${esc(r.desc)}</p>
                </article>
              `
                )
                .join('')}
            </div>
          </div>

          <!-- 分頁 2：四肢動脈止血帶（4 步驟＋雙圖並排） -->
          <div class="fa-tabpanel" role="tabpanel" id="bleeding-panel-tourniquet" aria-labelledby="bleeding-tab-tourniquet" hidden>
            <div class="fa-age-head">
              <h4>${esc(data.methods.tourniquet.label)}</h4>
              <span class="fa-badge fa-badge--danger">${esc(data.methods.tourniquet.badge)}</span>
            </div>

            <div class="fa-prep-chips fa-mt-sm">
              ${data.methods.tourniquet.prepTips.map((tip) => `<span class="fa-prep-chip">✔ ${esc(tip)}</span>`).join('')}
            </div>

            <div class="fa-media-split fa-mt-md">
              <div class="fa-media-split-text">
                <ol class="fa-steps">
                  ${data.methods.tourniquet.steps
                    .map(
                      (s, i) => `
                    <li class="fa-step-item">
                      <div class="fa-step-marker">
                        <span class="fa-step-index">${i + 1}</span>
                        <span class="fa-step-code">${esc(s.code)}</span>
                      </div>
                      <div class="fa-step-content">
                        <h5 class="fa-step-title">${esc(s.title)}</h5>
                        <p class="fa-step-desc">${esc(s.desc)}</p>
                      </div>
                    </li>
                  `
                    )
                    .join('')}
                </ol>

                <div class="fa-callout fa-callout--danger fa-mt-md" role="alert">
                  <strong>⛔ 絕對禁忌：到院前絕不可自行鬆開止血帶！</strong>
                  <p class="fa-danger-emphasis">${esc(data.methods.tourniquet.noReleaseWarning)}</p>
                </div>

                <div class="fa-evidence-box fa-mt-md">
                  <div class="fa-evidence-head">
                    <span class="fa-badge fa-badge--secondary">休克前 90% vs 休克後 10%</span>
                  </div>
                  <p>${esc(data.methods.tourniquet.evidence.summary)}</p>
                  <details class="fa-evidence-details">
                    <summary>查看實證醫學文獻出處（PMID / DOI）</summary>
                    <p class="fa-evidence-ref">
                      ${esc(data.methods.tourniquet.evidence.journal)}<br />
                      <a
                        href="https://doi.org/10.1097/SLA.0b013e31818842ba"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="fa-evidence-link"
                      >
                        ${esc(data.methods.tourniquet.evidence.pmid)} ｜ ${esc(data.methods.tourniquet.evidence.doi)} ↗
                      </a>
                    </p>
                  </details>
                </div>
              </div>

              <div class="fa-media-split-visual fa-visual-stack">
                ${renderSplitFigure(data.slides.tourniquetSteps, esc, '止血帶 4 步驟')}
                ${renderSplitFigure(data.slides.tourniquetTiming, esc, '止血時機實證')}
              </div>
            </div>
          </div>

          <!-- 分頁 3：非四肢軀幹與彈繃三角巾包紮 -->
          <div class="fa-tabpanel" role="tabpanel" id="bleeding-panel-trunk" aria-labelledby="bleeding-tab-trunk" hidden>
            <div class="fa-age-head">
              <h4>${esc(data.methods.trunkBandage.label)}</h4>
              <span class="fa-badge fa-badge--warning">${esc(data.methods.trunkBandage.badge)}</span>
            </div>

            <div class="fa-callout fa-callout--danger fa-mt-sm">
              <strong>非四肢／軀幹與連接部位絕對原則</strong>
              <p>${esc(data.methods.trunkBandage.trunkWarning)}</p>
            </div>

            <div class="fa-grid fa-grid--3 fa-mt-md">
              ${data.methods.trunkBandage.bandaging
                .map(
                  (b) => `
                <article class="fa-mini-card">
                  <h5>${esc(b.tool)}</h5>
                  <p>${esc(b.use)}</p>
                </article>
              `
                )
                .join('')}
            </div>
          </div>
        </div>
      </section>

      <!-- 區塊 4：官方止血教學影片 -->
      <section class="fa-block slide-section" data-slide-id="bleeding-video" data-slide-title="止血｜官方止血教學影片複習" aria-labelledby="bleeding-heading-4">
        <div class="fa-block-header">
          <span class="fa-kicker">課堂示範與課後複習（臺北市 2026 公版第 52 頁指定）</span>
          <h3 id="bleeding-heading-4" class="fa-block-title">官方創傷止血與止血帶教學影片</h3>
          <p class="fa-block-lead">臺北 e 大／臺北市政府消防局官方示範，可直接內嵌播放或點影片下方紅鈕另開 YouTube 觀看。</p>
        </div>

        <div class="fa-video-slot fa-mt-md" data-video-slot="bleeding"></div>
      </section>

      <dialog class="fa-lightbox" closedby="any" aria-label="止血教材圖示放大檢視">
        <div class="fa-lightbox-inner">
          <div class="fa-lightbox-head">
            <h4 class="fa-lightbox-title"></h4>
            <button type="button" class="fa-lightbox-close" aria-label="關閉放大視窗">✕ 關閉</button>
          </div>
          <img class="fa-lightbox-img" src="" alt="" />
          <p class="fa-lightbox-caption"></p>
        </div>
      </dialog>
    </div>
  `;

  initTabs(containerEl);

  const slotEl = containerEl.querySelector('[data-video-slot="bleeding"]');
  if (slotEl) {
    let mounted = false;
    if (typeof context.createVideoPlayer === 'function') {
      try {
        const playerNode = context.createVideoPlayer({
          id: video.id,
          title: video.title,
          description: video.description,
          youtubeId: video.youtubeId,
          youtubeUrl: video.youtubeUrl,
          youtubeSource: video.sourceLabel,
          youtubeLabel: '官方止血教學影片',
          defaultSource: 'youtube'
        });
        if (playerNode instanceof Node) {
          slotEl.appendChild(playerNode);
          mounted = true;
        } else if (typeof playerNode === 'string' && playerNode.trim()) {
          slotEl.innerHTML = playerNode;
          mounted = true;
        }
      } catch (err) {
        console.warn('[bleedingModule] createVideoPlayer 發生錯誤，改用內建播放器保底：', err);
      }
    }
    if (!mounted) {
      slotEl.appendChild(renderFallbackVideoPlayer(video, esc));
    }
  }

  bindGalleryLightbox(containerEl, setupDialog, context);
}
