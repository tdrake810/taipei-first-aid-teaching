/**
 * 單元三：民眾版創傷大出血控制與包紮止血（8 張獨立清爽投影片，徹底移除分頁 tabs）
 * 順序：① bleeding-golden → ② bleeding-signs → ③ bleeding-types → ④ bleeding-venous
 * → ⑤ bleeding-tourniquet → ⑥ bleeding-tourniquet-evidence → ⑦ bleeding-torso → ⑧ bleeding-video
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
      time: '2–6 分鐘',
      title: '嚴重動脈大出血快速失血休克致命',
      shortTitle: '動脈大出血快速休克致命',
      desc: '嚴重外傷動脈大出血 2–4 分鐘即可能進入休克，2–6 分鐘內恐危及生命。',
      shortDesc: '2–4 分鐘休克，2–6 分鐘危及生命。',
      tone: 'danger'
    },
    {
      badge: '救護空窗',
      time: '平均 6–8 分鐘',
      title: '救護車抵達現場平均時間',
      shortTitle: '救護車平均到場時間',
      desc: '等待 119 到場往往錯失黃金止血時機，唯有現場自救互救能守住生命防線。',
      shortDesc: '等救護車來不及，現場第一雙手決定生死。',
      tone: 'info'
    }
  ],
  safety: {
    title: '環境安全、自身防護與血液傳染觀念',
    points: [
      '急救前先確認現場環境安全（留意車流、危險物、玻璃碎片）。',
      'B 肝、C 肝、愛滋病主要經由不安全性行為、共用針頭與針扎傳染；完整皮膚單純接觸不會傳染。',
      '若自身手部「剛好有傷口」，請勿徒手碰觸血液（可指導傷患自壓或隔著乾淨布料／塑膠袋）；能配戴「防水手套」最理想。'
    ],
    shortPoints: [
      '先確認現場安全（車流、碎玻璃）',
      '完整皮膚接觸血液不會傳染愛滋或肝炎',
      '手有傷口勿碰血，戴防水手套最理想'
    ]
  },
  penShiDuan: [
    {
      char: '噴',
      title: '動脈噴射或持續湧出',
      desc: '鮮紅色血液隨著心跳節律一陣一陣噴湧而出，或血流如注、無法自行減緩。',
      shortDesc: '鮮血隨心跳噴射或持續湧出不止。'
    },
    {
      char: '濕',
      title: '衣物快速濕透或地面血泊',
      desc: '傷患衣物在短時間內大片浸透，或地面積聚明顯大量亮紅色鮮血（血泊）。',
      shortDesc: '衣物快速大片濕透，或地面積血泊。'
    },
    {
      char: '斷',
      title: '肢體斷裂或加壓無法止血',
      desc: '手臂或腿部發生截肢斷裂，或已經以敷料／彈繃加壓仍無效、血液持續滲透湧出。',
      shortDesc: '肢體斷裂，或加壓後仍持續滲血。'
    }
  ],
  vessels: [
    {
      type: '動脈出血',
      color: '鮮紅色',
      flow: '隨脈搏節律噴湧、流速快',
      pressure: '位置較深、血管內壓力極高',
      action: '單純徒手加壓難控制；四肢動脈大出血優先使用「止血帶」',
      shortAction: '四肢大出血優先「止血帶」',
      tone: 'danger'
    },
    {
      type: '靜脈出血',
      color: '暗紅色',
      flow: '血流較慢、呈穩定流出（不隨脈搏噴湧）',
      pressure: '血管內壓力中低',
      action: '直接以紗布或乾淨布料強力加壓 5–10 分鐘即可有效控制',
      shortAction: '紗布直接加壓 5–10 分鐘',
      tone: 'info'
    },
    {
      type: '微血管出血',
      color: '淺紅至鮮紅滲血',
      flow: '點狀慢慢滲出（如擦傷）',
      pressure: '壓力低',
      action: '清潔後直接輕壓包紮即可止血',
      shortAction: '清潔後輕壓包紮即可',
      tone: 'success'
    }
  ],
  pressureFormula: {
    formula: '血管內外壓差 ＝ 血管內的壓力 − 血管外面的壓力',
    explanation:
      '能否止住出血的科學關鍵就是「壓差」：當外部施加的壓力大於血管內部血壓，就能閉合血管破口阻止失血！動脈血壓遠高於靜脈，因此四肢動脈大出血需要更強大且持續的機械壓力（止血帶）。',
    shortExplanation: '外部壓力大於血管內壓才能止血！動脈壓高，四肢大出血需用止血帶。'
  },
  slides: {
    shock: {
      src: 'assets/slides/bleeding-shock.png',
      title: '認識失血程度、休克與致命黃金時間（5 公升／4 級進程）',
      caption: '成人總血量約 5 公升，依失血量分 4 級休克進程：失血達 30–40%（1500–2000 ml）即進入失償性休克、2–6 分鐘恐致命，務必在休克前立即止血！'
    },
    penShiDuan: {
      src: 'assets/slides/bleeding-pen-shi-duan.png',
      title: '消防署危及生命大出血三大辨識口訣：「噴、濕、斷」',
      caption: '符合「噴（噴射湧出）、濕（衣物濕透或血泊）、斷（肢體斷裂或加壓無效）」任一徵象，立即啟動緊急止血！'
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
  venous: {
    label: '靜脈出血與一般直接加壓止血',
    badge: '紗布優先・禁衛生紙・壓 5–10 分鐘',
    rules: [
      {
        title: '首選「紗布」，次選「乾淨衣物或布料」',
        desc: '優先使用醫療紗布直接覆蓋傷口加壓（建議家中醫藥箱常備紗布）；手邊沒有紗布時，可使用乾淨毛巾、衣物或布料替代。',
        shortDesc: '優先用醫療紗布，無紗布改用乾淨毛巾布料。'
      },
      {
        title: '嚴禁使用「衛生紙」止血！',
        desc: '衛生紙浸血濕掉後極易破裂碎裂，紙屑會黏附殘留在傷口內部，大幅增加感染風險並影響醫院後續清創處置。',
        shortDesc: '浸血易碎裂黏附傷口，增加感染與清創困難。'
      },
      {
        title: '持續用力直接加壓 5–10 分鐘',
        desc: '雙手垂直穩定對準出血點用力下壓至少 5–10 分鐘，直到出血明顯改善或 119 救護人員到達交接。',
        shortDesc: '雙手垂直對準出血點，穩定用力壓 5–10 分鐘。'
      },
      {
        title: '紗布濕透「直接疊加・切勿移除」',
        desc: '若第一塊紗布已吸滿血濕潤，請直接將新的紗布疊加在上方繼續施壓；千萬不要撕掉原紗布，以免扯落剛形成的凝血塊導致再度大出血！',
        shortDesc: '吸滿血直接疊加新紗布，切勿撕除扯落血塊！'
      },
      {
        title: '無骨折時可抬高患肢輔助（切勿中斷加壓）',
        desc: '確認傷患沒有骨折時，可將出血肢體抬高高於心臟輔助止血（抬高僅作輔助，過程中切勿放鬆或中斷對傷口的直接加壓）；若疑似骨折則絕對不可抬高。',
        shortDesc: '無骨折可抬高過心臟輔助，不可中斷加壓。'
      }
    ]
  },
  tourniquet: {
    label: '四肢動脈大出血：止血帶操作 4 步驟',
    badge: '僅限四肢・綁高綁緊',
    prepTips: [
      { full: '綁高綁緊（High and Tight）：套於近心端（靠近心臟這一側）', short: '近心端綁高綁緊' },
      { full: '緊急時可直接綁在衣物上', short: '可直接綁衣物上' },
      { full: '避開關節處（手肘、膝蓋）', short: '避開手肘／膝蓋' },
      { full: '先移除患肢口袋內物品（手機、鑰匙）', short: '清空口袋物品' }
    ],
    steps: [
      {
        code: '步驟 1',
        title: '近心端（靠近心臟這一側）套上並「確實拉緊束帶」',
        shortTitle: '近心端套上・先拉緊束帶',
        desc: '套於傷口上方近心端（避開關節並清空口袋物品），先將束帶用力拉到最緊貼合肢體——第一步束帶拉緊是有效止血的關鍵，不可只靠旋桿硬轉！',
        shortDesc: '先用力拉緊束帶貼合肢體，不可只靠旋桿。'
      },
      {
        code: '步驟 2',
        title: '旋桿朝向肢體外側',
        shortTitle: '旋桿朝向肢體外側',
        desc: '確認止血帶旋桿（絞棒）朝向肢體外側放置，避免在搬運或移動傷患時勾絆或影響活動。',
        shortDesc: '避免搬運傷患時勾絆或誤鬆。'
      },
      {
        code: '步驟 3',
        title: '旋緊旋桿直到出血停止或明顯減緩',
        shortTitle: '旋緊旋桿至出血停止',
        desc: '旋轉旋桿加壓，直到明顯可見的噴湧出血減緩或完全停止（過程中傷患會感到明顯疼痛屬正常現象，切勿因此放鬆）。',
        shortDesc: '轉至噴血停止，過程疼痛屬正常切勿放鬆。'
      },
      {
        code: '步驟 4',
        title: '固定旋桿、記錄時間交接 119（到院前絕不可鬆開）',
        shortTitle: '固定旋桿・記時間交 119',
        desc: '將旋桿穩固卡入固定槽、收妥束帶；若仍出血可再旋緊或於更近心端加上第 2 條。止血帶綁上止血後，在送達醫院交由醫師處置前，絕對不可自行鬆開或定時放鬆，只需記錄時間並交接 119！',
        shortDesc: '卡入固定槽並記時間；到院前絕不可鬆開！'
      }
    ],
    noReleaseWarning:
      '止血帶綁上止血後，在送達醫院交由醫師處置前，絕對不可自行鬆開或定時放鬆，只需記錄時間並交接 119！',
    shortNoReleaseWarning:
      '到院交由醫師前，絕不可自行鬆開或定時放鬆，僅記錄時間交接 119！',
    evidence: {
      pmid: 'PMID: 19106667',
      doi: 'DOI: 10.1097/SLA.0b013e31818842ba',
      journal: 'Kragh et al., Annals of Surgery（國際外科實證研究）',
      stats: [
        { label: '休克發生前即綁上止血帶', value: '90%', sub: '顯著高存活率', tone: 'success' },
        { label: '等到休克後才綁上止血帶', value: '10%', sub: '存活率驟降', tone: 'danger' }
      ],
      summary:
        '「止血時機，決定生死！」臨床實證研究證實：在傷患發生休克「之前」及早正確施打止血帶，存活率高達 90%；若等到休克發生後才使用止血帶，存活率會驟降至 10%！現場早一分鐘止血，就是生與死的差距。',
      shortSummary: '休克前綁上止血帶存活率 90%；等到休克後才綁驟降至 10%！'
    }
  },
  torsoBandage: {
    label: '非四肢軀幹持續加壓與彈繃、三角巾包紮',
    badge: '軀幹禁用止血帶・持續加壓',
    trunkWarning:
      '軀幹與連接部位（脖子、鼠蹊部（大腿根部）、腋下、胸腹部）無法且「絕不可使用止血帶」！必須以紗布或乾淨布料持續強力直接加壓，絕不中斷直到 119 救護人員抵達接手。',
    shortTrunkWarning:
      '脖子、鼠蹊部、腋下、胸腹部「絕不可用止血帶」！持續強力加壓至 119 接手。',
    bandaging: [
      {
        tool: '彈性繃帶（彈繃）',
        use: '適用於「非致命性出血」或「出血處已有效止血後」的持續加壓與敷料固定。纏繞時力道適中均勻，並留意末梢手指／腳趾有無發紫麻木。',
        shortUse: '非致命或已止血傷口加壓固定，留意末梢循環。'
      },
      {
        tool: '三角巾',
        use: '適用於大面積創傷包紮、頭頸／軀幹敷料固定，或折疊作為手臂懸吊托帶，減少傷肢晃動與再出血。',
        shortUse: '大面積敷料固定，或折疊作手臂懸吊防晃動。'
      },
      {
        tool: '止血帶 vs 包紮分工總結',
        use: '四肢致命動脈噴血 → 優先止血帶；靜脈與非四肢軀幹出血 → 持續強力直接加壓；輕中度或已止血傷口 → 彈繃與三角巾固定保護。',
        shortUse: '四肢噴血→止血帶；軀幹→持續加壓；輕傷→包紮固定。'
      }
    ]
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

function renderDualText(fullText, shortText, esc) {
  if (!shortText || shortText === fullText) return esc(fullText);
  return `<span class="pres-hide">${esc(fullText)}</span><span class="pres-only">${esc(shortText)}</span>`;
}

function renderDualList(fullList, shortList, esc) {
  const fullHtml = fullList.map((item) => `<li class="pres-hide">${esc(item)}</li>`).join('');
  const shortHtml = (shortList || fullList).map((item) => `<li class="pres-only">${esc(item)}</li>`).join('');
  return fullHtml + shortHtml;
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
      <a class="fa-btn fa-btn--primary" href="${esc(watchUrl)}" target="_blank" rel="noopener noreferrer">
        ↗ 在 YouTube 開啟官方影片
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
            <p>可點擊上方按鈕開啟臺北 e 大《創傷初步評估與處置新知》官方止血教學影片。</p>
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
  const setupDialog = typeof context.setupLightDismissDialog === 'function' ? context.setupLightDismissDialog : fallbackLightDismissDialog;

  const data = DEFAULT_BLEEDING_DATA;
  const video = resolveBleedingVideo(context.facts, data.video);

  containerEl.innerHTML = `
    <div class="fa-unit fa-unit--bleeding">
      <!-- ① 大出血黃金 2–6 分鐘、自身防護＋超大新版 bleeding-shock.png -->
      <section class="fa-block slide-section" data-slide-id="bleeding-golden" data-slide-title="止血｜大出血黃金 2–6 分鐘、失血休克與自身防護" aria-labelledby="bleeding-heading-1">
        <header class="fa-unit-header">
          <div class="fa-unit-eyebrow">UNIT 03 · 民眾版創傷控制出血與止血包紮</div>
          <h2 id="bleeding-heading-1" class="fa-unit-title">${esc(data.unitTitle)}</h2>
          <p class="fa-unit-subtitle">${esc(data.unitSubtitle)}</p>
          <div class="fa-source-chips">
            ${data.sources.map((s) => `<span class="fa-chip">教材依據：${esc(s)}</span>`).join('')}
          </div>
        </header>

        <div class="fa-block-header">
          <span class="fa-kicker">韌性台灣・控制大出血第一優先</span>
          <h3 class="fa-block-title">大出血黃金 2–6 分鐘與自身安全防護</h3>
        </div>

        <div class="fa-media-split">
          <div class="fa-media-split-text">
            <div class="fa-grid fa-grid--2">
              ${data.timeRace
                .map(
                  (item) => `
                <article class="fa-stat-card fa-stat-card--${esc(item.tone)}">
                  <span class="fa-badge fa-badge--${esc(item.tone)}">${esc(item.badge)}</span>
                  <div class="fa-stat-number">${esc(item.time)}</div>
                  <h4 class="fa-stat-title">${renderDualText(item.title, item.shortTitle, esc)}</h4>
                  <p class="fa-stat-desc">${renderDualText(item.desc, item.shortDesc, esc)}</p>
                </article>
              `
                )
                .join('')}
            </div>

            <article class="fa-alert-panel fa-alert-panel--secondary fa-mt-md">
              <span class="fa-badge fa-badge--info">安全第一・自我防護</span>
              <h4 class="fa-panel-title">${esc(data.safety.title)}</h4>
              <ul class="fa-check-list fa-check-list--info">
                ${renderDualList(data.safety.points, data.safety.shortPoints, esc)}
              </ul>
            </article>
          </div>
          <div class="fa-media-split-visual">
            ${renderSplitFigure(data.slides.shock, esc, '5 公升／4 級休克進程')}
          </div>
        </div>
      </section>

      <!-- ② 消防署「噴・濕・斷」三大警訊＋超大 bleeding-pen-shi-duan.png -->
      <section class="fa-block slide-section" data-slide-id="bleeding-signs" data-slide-title="止血｜消防署「噴、濕、斷」三大警訊" aria-labelledby="bleeding-heading-2">
        <div class="fa-block-header">
          <span class="fa-kicker">內政部消防署大出血辨識核心口訣</span>
          <h3 id="bleeding-heading-2" class="fa-block-title">危及生命大出血辨識：「噴・濕・斷」三大警訊</h3>
          <p class="fa-block-lead pres-hide">現場只要看到「噴、濕、斷」任一徵象，就是危及生命的嚴重出血，必須立刻止血！</p>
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
                    <p class="fa-psd-desc">${renderDualText(item.desc, item.shortDesc, esc)}</p>
                  </div>
                </article>
              `
                )
                .join('')}
            </div>
          </div>
          <div class="fa-media-split-visual">
            ${renderSplitFigure(data.slides.penShiDuan, esc, '消防署噴濕斷圖解')}
          </div>
        </div>
      </section>

      <!-- ③ 血管內外壓差原理＋動靜脈微血管比較表 -->
      <section class="fa-block slide-section" data-slide-id="bleeding-types" data-slide-title="止血｜血管內外壓差原理與三種出血比較" aria-labelledby="bleeding-heading-3">
        <div class="fa-block-header">
          <span class="fa-kicker">止血科學原理與出血分類</span>
          <h3 id="bleeding-heading-3" class="fa-block-title">血管內外壓差原理與動、靜、微血管比較</h3>
        </div>

        <div class="fa-formula-banner" role="note">
          <span class="fa-badge fa-badge--warning">止血物理關鍵</span>
          <div class="fa-formula-eq">${esc(data.pressureFormula.formula)}</div>
          <p class="fa-formula-desc">${renderDualText(data.pressureFormula.explanation, data.pressureFormula.shortExplanation, esc)}</p>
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
                  <td>${renderDualText(v.action, v.shortAction, esc)}</td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </section>

      <!-- ④ 獨立一頁：靜脈出血與一般直接加壓止血 -->
      <section class="fa-block slide-section" data-slide-id="bleeding-venous" data-slide-title="止血｜方法①：靜脈出血與直接加壓止血" aria-labelledby="bleeding-heading-4">
        <div class="fa-block-header">
          <div class="fa-age-head">
            <div>
              <span class="fa-kicker">止血方法 ①・一般傷口與靜脈出血</span>
              <h3 id="bleeding-heading-4" class="fa-block-title">${esc(data.venous.label)}</h3>
            </div>
            <span class="fa-badge fa-badge--info">${esc(data.venous.badge)}</span>
          </div>
        </div>

        <div class="fa-grid fa-grid--2">
          ${data.venous.rules
            .map(
              (r, idx) => `
            <article class="fa-mini-card ${idx === 1 ? 'fa-mini-card--danger' : ''}">
              <span class="fa-mini-num">要點 ${idx + 1}</span>
              <h4>${esc(r.title)}</h4>
              <p>${renderDualText(r.desc, r.shortDesc, esc)}</p>
            </article>
          `
            )
            .join('')}
        </div>
      </section>

      <!-- ⑤ 獨立一頁：四肢動脈大出血—止血帶操作 4 步驟＋紅字警語＋超大 tourniquet-steps.png -->
      <section class="fa-block slide-section" data-slide-id="bleeding-tourniquet" data-slide-title="止血｜方法②：四肢動脈止血帶 4 步驟" aria-labelledby="bleeding-heading-5">
        <div class="fa-block-header">
          <div class="fa-age-head">
            <div>
              <span class="fa-kicker">止血方法 ②・四肢致命動脈大出血</span>
              <h3 id="bleeding-heading-5" class="fa-block-title">${esc(data.tourniquet.label)}</h3>
            </div>
            <span class="fa-badge fa-badge--danger">${esc(data.tourniquet.badge)}</span>
          </div>
        </div>

        <div class="fa-prep-chips">
          ${data.tourniquet.prepTips.map((tip) => `<span class="fa-prep-chip">✔ ${renderDualText(tip.full, tip.short, esc)}</span>`).join('')}
        </div>

        <div class="fa-media-split fa-mt-md">
          <div class="fa-media-split-text">
            <ol class="fa-steps">
              ${data.tourniquet.steps
                .map(
                  (s, i) => `
                <li class="fa-step-item">
                  <div class="fa-step-marker">
                    <span class="fa-step-index">${i + 1}</span>
                    <span class="fa-step-code">${esc(s.code)}</span>
                  </div>
                  <div class="fa-step-content">
                    <h4 class="fa-step-title">${renderDualText(s.title, s.shortTitle, esc)}</h4>
                    <p class="fa-step-desc">${renderDualText(s.desc, s.shortDesc, esc)}</p>
                  </div>
                </li>
              `
                )
                .join('')}
            </ol>

            <div class="fa-callout fa-callout--danger fa-mt-sm" role="alert">
              <strong>⛔ 絕對禁忌：到院前絕不可自行鬆開止血帶！</strong>
              <p class="fa-danger-emphasis">${renderDualText(data.tourniquet.noReleaseWarning, data.tourniquet.shortNoReleaseWarning, esc)}</p>
            </div>
          </div>

          <div class="fa-media-split-visual">
            ${renderSplitFigure(data.slides.tourniquetSteps, esc, '止血帶 4 步驟')}
          </div>
        </div>
      </section>

      <!-- ⑥ 獨立一頁：止血時機決定生死—休克前 90% vs 休克後 10% 實證＋超大 tourniquet-timing.png -->
      <section class="fa-block slide-section" data-slide-id="bleeding-tourniquet-evidence" data-slide-title="止血｜實證數據：休克前 90% vs 休克後 10%" aria-labelledby="bleeding-heading-6">
        <div class="fa-block-header">
          <span class="fa-kicker">實證醫學關鍵數據・早一分鐘決定生死</span>
          <h3 id="bleeding-heading-6" class="fa-block-title">止血時機決定生死：休克前 90% vs 休克後 10%</h3>
        </div>

        <div class="fa-media-split">
          <div class="fa-media-split-text">
            <div class="fa-grid fa-grid--2">
              ${data.tourniquet.evidence.stats
                .map(
                  (st) => `
                <article class="fa-stat-card fa-stat-card--${esc(st.tone === 'success' ? 'info' : 'danger')}">
                  <span class="fa-badge fa-badge--${esc(st.tone)}">${esc(st.sub)}</span>
                  <div class="fa-stat-number">${esc(st.value)}</div>
                  <h4 class="fa-stat-title">${esc(st.label)}</h4>
                </article>
              `
                )
                .join('')}
            </div>

            <div class="fa-evidence-box fa-mt-md">
              <div class="fa-evidence-head">
                <span class="fa-badge fa-badge--secondary">為什麼不能等休克才綁？</span>
              </div>
              <p>${renderDualText(data.tourniquet.evidence.summary, data.tourniquet.evidence.shortSummary, esc)}</p>
              <details class="fa-evidence-details pres-hide">
                <summary>查看實證醫學文獻出處（PMID / DOI）</summary>
                <p class="fa-evidence-ref">
                  ${esc(data.tourniquet.evidence.journal)}<br />
                  <a
                    href="https://doi.org/10.1097/SLA.0b013e31818842ba"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="fa-evidence-link"
                  >
                    ${esc(data.tourniquet.evidence.pmid)} ｜ ${esc(data.tourniquet.evidence.doi)} ↗
                  </a>
                </p>
              </details>
            </div>
          </div>

          <div class="fa-media-split-visual">
            ${renderSplitFigure(data.slides.tourniquetTiming, esc, '休克前 90% vs 休克後 10%')}
          </div>
        </div>
      </section>

      <!-- ⑦ 獨立一頁：非四肢軀幹／頸部／鼠蹊部持續加壓＋彈繃與三角巾包紮 -->
      <section class="fa-block slide-section" data-slide-id="bleeding-torso" data-slide-title="止血｜方法③：非四肢軀幹持續加壓與彈繃三角巾包紮" aria-labelledby="bleeding-heading-7">
        <div class="fa-block-header">
          <div class="fa-age-head">
            <div>
              <span class="fa-kicker">止血方法 ③・非四肢部位與後續包紮固定</span>
              <h3 id="bleeding-heading-7" class="fa-block-title">${esc(data.torsoBandage.label)}</h3>
            </div>
            <span class="fa-badge fa-badge--warning">${esc(data.torsoBandage.badge)}</span>
          </div>
        </div>

        <div class="fa-callout fa-callout--danger">
          <strong>非四肢／軀幹與連接部位絕對原則</strong>
          <p>${renderDualText(data.torsoBandage.trunkWarning, data.torsoBandage.shortTrunkWarning, esc)}</p>
        </div>

        <div class="fa-grid fa-grid--3 fa-mt-md">
          ${data.torsoBandage.bandaging
            .map(
              (b) => `
            <article class="fa-mini-card">
              <h4>${esc(b.tool)}</h4>
              <p>${renderDualText(b.use, b.shortUse, esc)}</p>
            </article>
          `
            )
            .join('')}
        </div>
      </section>

      <!-- ⑧ 專屬影片頁：臺北 e 大／消防局創傷止血官方影片（ztEZ9B298FY） -->
      <section class="fa-block slide-section slide-section--video" data-slide-id="bleeding-video" data-slide-title="止血｜官方教學影片：創傷止血與止血帶操作" aria-labelledby="bleeding-heading-8">
        <div class="fa-block-header">
          <span class="fa-kicker">臺北市 2026 公版第 52 頁指定（臺北 e 大／臺北市政府消防局）</span>
          <h3 id="bleeding-heading-8" class="fa-block-title">官方教學影片：創傷止血與止血帶操作</h3>
        </div>
        <div class="fa-video-slot fa-video-slot--full" data-video-slot="bleeding"></div>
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
