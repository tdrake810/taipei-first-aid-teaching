/**
 * 單元二：民眾版異物哽塞排除法（9 張清爽單焦點投影片）
 * 支援雙模式文案：一般閱讀完整詳解（.pres-hide）× 課堂投影極簡大字關鍵句（.pres-only）
 * 順序：① choking-signs → ② choking-adult-back → ③ choking-adult-abd → ④ choking-unconscious
 * → ⑤ choking-special → ⑥ choking-child → ⑦ choking-infant-back → ⑧ choking-infant-chest → ⑨ choking-video
 * 遵循 CONTRACT.md 介面契約：導出 mountChokingModule(containerEl, context)
 */

const DEFAULT_CHOKING_DATA = {
  unitTitle: '單元二：異物哽塞排除法（哈姆立克急救法）',
  unitSubtitle: '先完整掌握成人「5 背擊 → 5 腹推」與意識喪失處置，再獨立學習肥胖／孕婦及小兒嬰兒排除手法',
  sources: [
    '臺北市政府消防局 2026 基本救命術公版教材（第 29–42 頁）',
    '臺北市政府臺北 e 大《兒童及嬰兒急救及異物哽塞處置》',
    '2025/2026 最新民眾版嬰幼兒急救指引'
  ],
  severity: {
    mild: {
      title: '輕度哽塞（用力咳嗽）',
      badge: '鼓勵咳嗽・絕不干擾',
      signs: [
        '意識清醒、仍能出聲說話',
        '正在用力自發性咳嗽換氣'
      ],
      actionTitle: '正確處置原則',
      action:
        '鼓勵患者持續「用力咳嗽」與「出力呼吸」，絕對不要拍打背部或進行腹部推壓，以免干擾人體最有效的自然咳嗽排異物機制；並留在身旁密切觀察是否惡化。',
      shortAction: '鼓勵用力咳嗽，絕對不要拍背干擾！'
    },
    severe: {
      title: '重度哽塞（立即介入）',
      badge: '危及生命・先撥 119',
      signs: [
        '雙手掐住脖子（國際求救手勢）',
        '咳不出聲、不能說話或不能呼吸',
        '吸氣高頻喘鳴聲、嘴唇發紫軟弱'
      ],
      actionTitle: '第一句話與第一步',
      action:
        '立即詢問患者「你噎到了嗎？」若患者點頭或無法出聲，立刻先撥打 119，並安撫告知「我現在要幫你排除異物，請別擔心」，隨即開始 5 次背擊＋5 次腹推！',
      shortAction: '問「噎到了嗎？」→ 撥 119 → 5 背擊＋5 腹推！'
    }
  },
  slides: {
    backblows: {
      src: 'assets/slides/choking-backblows.png',
      title: '2026 新版第一步：背部拍擊 5 次',
      caption: '讓患者身體前傾，一手支撐其胸部、前腳站穩，另一手掌根在兩肩胛骨之間用力拍擊 5 次。'
    },
    heimlich: {
      src: 'assets/slides/choking-heimlich.png',
      title: '2026 新版第二步：腹部快速推壓 5 次',
      caption: '站在患者身後採弓箭步，拳眼置於肚臍稍上方，另一手包住拳頭向內向上快速推擠 5 次。'
    },
    infantBack: {
      src: 'assets/slides/choking-infant.png',
      title: '未滿 1 歲嬰兒：背部拍擊 5 次（俯臥頭低於胸）',
      caption: '將嬰兒臉朝下俯臥於前臂、一手托穩下顎（避開頸部氣管），以掌根在兩肩胛骨之間拍擊 5 次。'
    },
    infantChest: {
      src: 'assets/slides/choking-infant-chest.png',
      title: '最新指引：未滿 1 歲嬰兒【單手掌根壓胸 5 次】',
      caption: '單臂托抱嬰兒仰臥（頭低腳高），另一空閒手以「單手掌根」按壓兩乳頭連線正下方胸骨 5 次並目視口腔（最新 2025/2026 指引已取消雙手指法）。'
    }
  },
  adult: {
    backblowSteps: [
      {
        code: 'STEP 1',
        title: '確認並「先撥打 119」',
        desc: '詢問「你噎到了嗎？」患者點頭或無法發聲時，立刻請旁人或自行撥打 119 求救，並安撫患者切勿慌張。',
        short: '點頭或無法出聲 → 立刻先撥打 119！'
      },
      {
        code: 'STEP 2',
        title: '先做「背部拍擊 5 次」',
        desc: '讓患者身體微向前傾，施救者以一手支撐其胸部、前腳微彎站穩於患者前方，另一手掌根在「兩肩胛骨之間」用力拍擊 5 次。',
        short: '身體前傾護胸，掌根拍擊兩肩胛骨間 5 次。'
      }
    ],
    abdominalSteps: [
      {
        code: 'STEP 3',
        title: '再做「腹部快速推壓 5 次」',
        desc: '站於患者身後採「弓箭步」（前腳置於患者雙腳之間以防突然癱軟滑倒）；一手握拳（大拇指與食指形成之「拳眼」面向患者腹部），放於上腹部正中線、肚臍稍上方，另一手包住拳頭，用力「向內、向上（後上方）」快速瞬間推擠 5 次。',
        short: '弓箭步站身後，拳眼放肚臍稍上方向內向上推 5 次。'
      },
      {
        code: 'STEP 4',
        title: '交替重複並檢視排異',
        desc: '重複操作「背部拍擊 5 下＋腹部快速推壓 5 次」，每次交替觀察異物是否吐出，直到異物排除、患者意識喪失或 119 救護人員接手。',
        short: '5 背擊＋5 腹推交替，直到吐出或失去意識。'
      }
    ],
    note: '為什麼一定要採「弓箭步」？萬一患者在過程中因缺氧突然失去意識癱軟，施救者大腿能穩穩托住並順勢安全下放至地面，避免頭部撞擊受傷。',
    shortNote: '弓箭步可在患者突然癱軟時順勢托住、避免頭部撞傷。'
  },
  unconsciousSteps: [
    {
      num: 1,
      title: '弓箭步後退・安全仰躺',
      desc: '若異物無法排除且患者意識喪失癱軟在身上時，施救者弓箭步之後腳往後退，順勢緩衝並小心迅速讓患者仰躺於堅硬地面。',
      short: '後腳退步緩衝，小心讓患者仰躺硬地。'
    },
    {
      num: 2,
      title: '手機撥 119 並開擴音',
      desc: '若尚未求救立即用自己手機撥打 119 並按下擴音，同步接受 119 執勤員線上指導並請旁人取得 AED。',
      short: '確認已撥 119 開擴音，並請旁人取 AED。'
    },
    {
      num: 3,
      title: '壓額抬下巴・清可見異物',
      desc: '以壓額抬下巴法打開呼吸道，同時目視檢查口腔；若發現嘴內有清楚可見的固體異物，先以手指小心清除（切忌盲目深挖）。',
      short: '打開口腔只清「清楚可見」異物，禁盲挖。'
    },
    {
      num: 4,
      title: '壓胸 30 次並目視口腔',
      desc: '立即給予胸部按壓 30 次（每分鐘 100–120 次速率，手勢同民眾版 CPR，藉胸腔壓力推擠出異物），壓完 30 下務必再次目視檢查口腔有無異物排出，重複循環直到阻塞解除或 119 救護人員接手。',
      short: '壓胸 30 下（100–120/分）→ 再看口腔循環！'
    }
  ],
  specialGroup: {
    steps: [
      {
        code: 'STEP 1',
        title: '先撥打 119 ＋ 背部拍擊 5 次',
        desc: '確認為重度異物哽塞後先啟動 119 求救，讓患者身體前傾並支撐胸部，於兩肩胛骨之間用力拍擊 5 次。',
        short: '先撥 119，前傾護胸拍擊兩肩胛骨間 5 次。'
      },
      {
        code: 'STEP 2',
        title: '改壓「胸骨下半部（兩乳頭連線中點）」',
        desc: '因孕婦腹中有胎兒或肥胖者雙手無法環抱肚臍上方，環抱推壓點改移至「胸骨下半部／兩乳頭連線中點」，完全避開隆起腹部與胎兒。',
        short: '推壓點改至胸骨下半部，避開腹部與胎兒。'
      },
      {
        code: 'STEP 3',
        title: '水平向內快速推壓 5 次並交替',
        desc: '拳眼貼於胸骨下半部、另一手包覆，快速水平向內（往身體中心）瞬間推壓 5 次，與 5 次背部拍擊交替直到異物排出或 119 到場。',
        short: '水平向內推壓 5 次，與 5 背擊交替重複。'
      }
    ],
    note: '核心禁忌：切勿對孕婦隆起之腹部施力，也不可壓迫肋骨最下緣軟組織，以免造成子宮、胎兒或腹腔內臟受損。',
    shortNote: '嚴禁壓迫孕婦隆起腹部或肋骨最下緣軟組織！'
  },
  childGroup: {
    steps: [
      {
        code: 'STEP 1',
        title: '辨識重度哽塞並先撥打 119',
        desc: '1 歲以上兒童無法出聲、咳嗽微弱或嘴唇發紫時，立即請旁人或以手機開擴音撥打 119。',
        short: '無法發聲或發紫，立即撥打 119。'
      },
      {
        code: 'STEP 2',
        title: '跪姿配合身高・背部拍擊 5 次',
        desc: '施救者採單膝或雙膝跪姿配合兒童身高，讓兒童微向前傾、一手護胸，另一手掌根在兩肩胛骨之間拍擊 5 次（力道依兒童體型調整）。',
        short: '單／雙膝跪地配合身高，背擊 5 次。'
      },
      {
        code: 'STEP 3',
        title: '腹部快速推壓 5 次並交替重複',
        desc: '從後方環抱腰部，拳眼置於肚臍稍上方向內向上推壓 5 次，與 5 次背部拍擊交替直到異物吐出。若失去意識則平放地面改做胸部按壓 30 下並目視口腔。',
        short: '肚臍上方腹推 5 次交替，依體型調力道。'
      }
    ]
  },
  infantBackSteps: [
    {
      code: 'STEP 1',
      title: '確認重度哽塞並請人撥打 119',
      desc: '未滿 1 歲嬰兒無法哭出聲、微弱咳嗽、臉色發紫或呼吸困難時立即處置（嚴禁做成人腹部推壓，以免傷及脆弱肝臟與腹腔器官）。',
      short: '嚴禁成人腹推！立即請人撥打 119。'
    },
    {
      code: 'STEP 2',
      title: '俯臥前臂（頭低於胸）・托穩下顎',
      desc: '將嬰兒臉朝下俯臥於施救者前臂並靠在大腿上穩固支撐，一手托住嬰兒下顎與胸骨（切勿壓迫脖子氣管），保持頭部略低於胸部。',
      short: '俯臥前臂頭低於胸，穩托下顎避開氣管。'
    },
    {
      code: 'STEP 3',
      title: '兩肩胛骨之間拍擊 5 次',
      desc: '以另一手掌根在嬰兒兩肩胛骨之間穩定拍擊 5 次，拍完立刻準備翻身進行胸壓 5 次。',
      short: '掌根穩定拍擊兩肩胛骨之間 5 次。'
    }
  ],
  infantChestSteps: [
    {
      code: 'STEP 1',
      title: '翻身仰臥・單臂托抱頭低腳高',
      desc: '用空出之手臂夾護嬰兒後腦勺與背部，穩穩翻轉為仰臥置於前臂與大腿上，保持「頭低腳高」姿勢，一手全程托穩頭頸與背部。',
      short: '夾護頭背翻身仰臥，單臂托穩頭低腳高。'
    },
    {
      code: 'STEP 2',
      title: '【單手掌根】壓兩乳連線正下方 5 次',
      desc: '單臂托抱時僅有一手空閒，明確以「單手掌根按壓法」在兩乳頭連線中點正下方胸骨快速向下按壓 5 次（最新 2025/2026 AHA 指引已正式取消雙手指／兩指法！）。',
      short: '以「單手掌根」壓兩乳連線正下方 5 次（取消雙手指）。'
    },
    {
      code: 'STEP 3',
      title: '目視檢查口腔（只取可見異物）',
      desc: '每輪 5 次背擊＋5 次單手掌根胸壓後，張開嬰兒嘴巴查看：僅在「清楚看見」固體異物時小心取出，絕不可盲目伸手掏挖以免推入更深！',
      short: '目視口腔只取清楚可見異物，嚴禁盲挖！'
    }
  ],
  infantUnconsciousNote:
    '若嬰兒失去意識無反應，立即平放於堅硬平面、手機開擴音撥打 119；雙手皆解放後，改採「雙拇指環抱胸廓法（首選）」或「單手掌根按壓法」進行民眾版持續胸外按壓，並於每輪檢查口腔僅移除清楚可見之異物。',
  infantUnconsciousShort: '若失去意識平放硬地，改採雙拇指環抱（首選）或單手掌根持續壓胸！',
  video: {
    id: 'choking-dual-video',
    title: '異物哽塞排除法官方示範與本機離線影片（臺北 e 大／臺北市政府消防局）',
    description: '雙模式播放器：內嵌臺北市政府臺北 e 大／臺北市政府消防局官方教學影片（EGHG6p_JcCQ），並支援本機離線影片（assets/video/heimlich-local.mp4）切換。',
    sourceLabel: '臺北市政府臺北 e 大／臺北市政府消防局官方影片 ＋ 本機離線影片',
    youtubeId: 'EGHG6p_JcCQ',
    youtubeUrl: 'https://www.youtube.com/watch?v=EGHG6p_JcCQ',
    nfaChannelUrl: 'https://www.disasterlearning.gov.taipei/tw/News_Content.aspx?n=38&s=A6E78EC841EEAA07',
    localSrc: 'assets/video/heimlich-local.mp4',
    localFallbackSrc: '../哈姆立克急救法_v01_1204.mp4',
    localLabel: '本機離線影片（哈姆立克教學）',
    youtubeLabel: '臺北 e 大／消防局官方 YouTube 影片',
    defaultTab: 'youtube'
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

function renderDualText(fullText, shortText, esc, tag = 'p', cls = '') {
  if (!shortText) return `<${tag}${cls ? ` class="${cls}"` : ''}>${esc(fullText)}</${tag}>`;
  const hideCls = cls ? `${cls} pres-hide` : 'pres-hide';
  const onlyCls = cls ? `${cls} pres-only` : 'pres-only';
  return `<${tag} class="${hideCls}">${esc(fullText)}</${tag}><${tag} class="${onlyCls}">${esc(shortText)}</${tag}>`;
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
const ALLOWED_OFFICIAL_SOURCE_RE = /臺北|台北|內政部消防署|消防署|EGHG6p_JcCQ/i;

function isAllowedOfficialVideo(item) {
  if (!item || typeof item !== 'object') return false;
  const checkStr = `${item.title || ''} ${item.source || ''} ${item.channel || ''} ${item.youtubeId || ''} ${item.url || ''}`;
  return ALLOWED_OFFICIAL_SOURCE_RE.test(checkStr);
}

function resolveChokingVideo(facts, fallbackVideo) {
  if (!facts || typeof facts !== 'object') return fallbackVideo;
  const pools = [];
  if (facts.choking?.video) pools.push(facts.choking.video);
  if (Array.isArray(facts.choking?.videos)) pools.push(...facts.choking.videos);
  if (Array.isArray(facts.videos)) pools.push(...facts.videos);
  if (facts.videos && typeof facts.videos === 'object' && !Array.isArray(facts.videos)) {
    Object.entries(facts.videos).forEach(([k, v]) => {
      if (v && typeof v === 'object') pools.push({ _key: k, ...v });
    });
  }
  if (Array.isArray(facts.officialVideos)) pools.push(...facts.officialVideos);

  const safePools = pools.filter(isAllowedOfficialVideo);
  const found =
    safePools.find((item) => extractYoutubeId(item.youtubeId || item.videoId || item.url || item.youtubeUrl) === 'EGHG6p_JcCQ') ||
    safePools.find((item) => {
      const hay = `${item._key || ''} ${item.id || ''} ${item.unit || ''} ${item.category || ''} ${item.title || ''}`.toLowerCase();
      return ['choking', 'heimlich', '哽塞', '梗塞', '哈姆立克'].some((k) => hay.includes(k));
    });

  if (!found) return fallbackVideo;
  const ytId = extractYoutubeId(found.youtubeId || found.videoId || found.url || found.youtubeUrl) || fallbackVideo.youtubeId;
  return {
    ...fallbackVideo,
    title: found.title || fallbackVideo.title,
    description: found.description || found.notes || fallbackVideo.description,
    sourceLabel: found.source || found.channel || found.org || fallbackVideo.sourceLabel,
    youtubeId: ytId,
    youtubeUrl: found.url || found.youtubeUrl || (ytId ? `https://www.youtube.com/watch?v=${ytId}` : fallbackVideo.youtubeUrl),
    localSrc: found.localSrc || found.localVideoPath || found.localPath || fallbackVideo.localSrc,
    defaultTab: ytId ? 'youtube' : 'local'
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

function renderStepList(steps, esc, startIndex = 1) {
  return `
    <ol class="fa-steps">
      ${steps
        .map(
          (s, i) => `
        <li class="fa-step-item">
          <div class="fa-step-marker">
            <span class="fa-step-index">${startIndex + i}</span>
            <span class="fa-step-code">${esc(s.code)}</span>
          </div>
          <div class="fa-step-content">
            <h4 class="fa-step-title">${esc(s.title)}</h4>
            ${renderDualText(s.desc, s.short, esc, 'p', 'fa-step-desc')}
          </div>
        </li>
      `
        )
        .join('')}
    </ol>
  `;
}

function renderDualFallbackPlayer(video, esc, initTabs) {
  const wrap = document.createElement('div');
  wrap.className = 'fa-video-fallback';
  const ytId = extractYoutubeId(video.youtubeId || video.youtubeUrl);
  const watchUrl = video.youtubeUrl || (ytId ? `https://www.youtube.com/watch?v=${ytId}` : '#');
  const preferLocal = video.defaultTab === 'local' || !ytId;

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
    <div class="fa-tabs fa-mt-sm">
      <div class="fa-tablist" role="tablist" aria-label="異物哽塞影片來源切換">
        <button
          type="button"
          class="fa-tab"
          role="tab"
          id="choking-vid-tab-yt"
          aria-selected="${preferLocal ? 'false' : 'true'}"
          aria-controls="choking-vid-panel-yt"
          tabindex="${preferLocal ? '-1' : '0'}"
        >
          ${esc(video.youtubeLabel || '官方 YouTube 影片')}
        </button>
        <button
          type="button"
          class="fa-tab"
          role="tab"
          id="choking-vid-tab-local"
          aria-selected="${preferLocal ? 'true' : 'false'}"
          aria-controls="choking-vid-panel-local"
          tabindex="${preferLocal ? '0' : '-1'}"
        >
          ${esc(video.localLabel || '本機離線影片')}
        </button>
      </div>

      <div class="fa-tabpanel" role="tabpanel" id="choking-vid-panel-yt" aria-labelledby="choking-vid-tab-yt" ${preferLocal ? 'hidden' : ''}>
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
                <p>點擊上方按鈕開啟臺北市政府臺北 e 大／消防局官方異物哽塞教學影片。</p>
              </div>`
        }
      </div>

      <div class="fa-tabpanel" role="tabpanel" id="choking-vid-panel-local" aria-labelledby="choking-vid-tab-local" ${preferLocal ? '' : 'hidden'}>
        <div class="fa-video-frame fa-video-frame--local">
          <video controls playsinline preload="metadata" class="fa-local-video">
            <source src="${esc(video.localSrc)}" type="video/mp4" />
            您的瀏覽器不支援 HTML5 影片播放。
          </video>
        </div>
        <p class="fa-local-error" hidden>
          目前為線上複習模式，請直接切換至官方 YouTube 影片觀看（本機影片僅供教室無網路投影使用）。
        </p>
      </div>
    </div>
  `;

  const videoEl = wrap.querySelector('video');
  const errEl = wrap.querySelector('.fa-local-error');
  videoEl?.addEventListener('error', () => {
    if (errEl) errEl.hidden = false;
  });
  initTabs(wrap);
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

export function mountChokingModule(containerEl, context = {}) {
  if (!containerEl) return;
  const esc = typeof context.escapeHtml === 'function' ? context.escapeHtml : defaultEscapeHtml;
  const initTabs = typeof context.initAccessibleTabs === 'function' ? context.initAccessibleTabs : fallbackInitTabs;
  const setupDialog = typeof context.setupLightDismissDialog === 'function' ? context.setupLightDismissDialog : fallbackLightDismissDialog;

  const data = DEFAULT_CHOKING_DATA;
  const video = resolveChokingVideo(context.facts, data.video);

  containerEl.innerHTML = `
    <div class="fa-unit fa-unit--choking">
      <!-- ① 輕度 vs 重度哽塞辨識 -->
      <section class="fa-block slide-section" data-slide-id="choking-signs" data-slide-title="哽塞｜輕度與重度辨識（2026 公版）" aria-labelledby="choking-heading-1">
        <header class="fa-unit-header">
          <div class="fa-unit-eyebrow">UNIT 02 · 民眾版異物哽塞排除法（成人篇）</div>
          <h2 id="choking-heading-1" class="fa-unit-title">${esc(data.unitTitle)}</h2>
          <p class="fa-unit-subtitle">${esc(data.unitSubtitle)}</p>
          <div class="fa-source-chips">
            ${data.sources.map((s) => `<span class="fa-chip">教材依據：${esc(s)}</span>`).join('')}
          </div>
          <div class="fa-unit-quick-jump fa-mt-sm">
            <a class="fa-btn fa-btn--outline fa-btn--compact" href="#choking-child-anchor">
              👶 家長／保母複習：跳至小兒篇 ↓
            </a>
          </div>
        </header>

        <div class="fa-block-header">
          <span class="fa-kicker">2026 公版第一步・分辨輕重度</span>
          <h3 class="fa-block-title">輕度 vs 重度異物哽塞辨識</h3>
        </div>

        <div class="fa-callout fa-callout--danger pres-hide">
          <strong>2026 公版口訣</strong>
          <p>發現雙手掐脖先問「你噎到了嗎？」→ 重度哽塞<strong>先撥打 119</strong> → <strong>先背部拍擊 5 次</strong> → <strong>再腹部快速推壓 5 次</strong>，交替重複！</p>
        </div>

        <div class="fa-choking-flow-strip pres-only" role="note" aria-label="2026 公版重度哽塞處置口訣流程">
          <div class="fa-choking-flow-row">
            <span class="fa-flow-pill">① 問「噎到了嗎？」</span>
            <span class="fa-flow-arrow" aria-hidden="true">→</span>
            <span class="fa-flow-pill">② 撥 119</span>
            <span class="fa-flow-arrow" aria-hidden="true">→</span>
            <span class="fa-flow-pill fa-flow-pill--accent">③ 5 次背擊</span>
            <span class="fa-flow-arrow" aria-hidden="true">→</span>
            <span class="fa-flow-pill fa-flow-pill--accent">④ 5 次腹推</span>
          </div>
          <div class="fa-choking-flow-note">
            🔄 ③ 5 次背擊 ⇄ ④ 5 次腹推 交替直到排出或失去意識
          </div>
        </div>

        <div class="fa-grid fa-grid--2 fa-mt-md fa-choking-compare-grid">
          <article class="fa-compare-card fa-compare-card--success">
            <span class="fa-badge fa-badge--success">${esc(data.severity.mild.badge)}</span>
            <h4 class="fa-panel-title">${esc(data.severity.mild.title)}</h4>
            <ul class="fa-check-list fa-check-list--success">
              ${data.severity.mild.signs.map((s) => `<li>${esc(s)}</li>`).join('')}
            </ul>
            <div class="fa-action-box fa-action-box--success">
              <strong>${esc(data.severity.mild.actionTitle)}</strong>
              ${renderDualText(data.severity.mild.action, data.severity.mild.shortAction, esc)}
            </div>
          </article>

          <article class="fa-compare-card fa-compare-card--danger">
            <span class="fa-badge fa-badge--danger">${esc(data.severity.severe.badge)}</span>
            <h4 class="fa-panel-title">${esc(data.severity.severe.title)}</h4>
            <ul class="fa-check-list">
              ${data.severity.severe.signs.map((s) => `<li>${esc(s)}</li>`).join('')}
            </ul>
            <div class="fa-action-box fa-action-box--danger">
              <strong>${esc(data.severity.severe.actionTitle)}</strong>
              ${renderDualText(data.severity.severe.action, data.severity.severe.shortAction, esc)}
            </div>
          </article>
        </div>
      </section>

      <!-- ② 成人重度①：先問、撥 119、背部拍擊 5 次＋超大 choking-backblows.png -->
      <section class="fa-block slide-section" data-slide-id="choking-adult-back" data-slide-title="哽塞｜成人重度①：撥 119 與背部拍擊 5 次" aria-labelledby="choking-heading-2">
        <div class="fa-block-header">
          <span class="fa-kicker">成人篇・2026 新版第一步</span>
          <h3 id="choking-heading-2" class="fa-block-title">成人重度①：先撥 119 → 背部拍擊 5 次</h3>
        </div>

        <div class="fa-media-split">
          <div class="fa-media-split-text">
            ${renderStepList(data.adult.backblowSteps, esc, 1)}
          </div>
          <div class="fa-media-split-visual">
            ${renderSplitFigure(data.slides.backblows, esc, '先背擊 5 次')}
          </div>
        </div>
      </section>

      <!-- ③ 成人重度②：腹部快速推壓 5 次（哈姆立克）＋超大 choking-heimlich.png -->
      <section class="fa-block slide-section" data-slide-id="choking-adult-abd" data-slide-title="哽塞｜成人重度②：腹部快速推壓 5 次" aria-labelledby="choking-heading-3">
        <div class="fa-block-header">
          <span class="fa-kicker">成人篇・2026 新版第二步</span>
          <h3 id="choking-heading-3" class="fa-block-title">成人重度②：腹部快速推壓 5 次（哈姆立克法）</h3>
        </div>

        <div class="fa-media-split">
          <div class="fa-media-split-text">
            ${renderStepList(data.adult.abdominalSteps, esc, 3)}
            <div class="fa-callout fa-callout--accent fa-mt-md">
              <strong>講師實務叮嚀（弓箭步）：</strong>
              ${renderDualText(data.adult.note, data.adult.shortNote, esc)}
            </div>
          </div>
          <div class="fa-media-split-visual">
            ${renderSplitFigure(data.slides.heimlich, esc, '再腹推 5 次')}
          </div>
        </div>
      </section>

      <!-- ④ 成人意識喪失處置 4 步驟 -->
      <section class="fa-block slide-section" data-slide-id="choking-unconscious" data-slide-title="哽塞｜成人患者意識喪失處置流程" aria-labelledby="choking-heading-4">
        <div class="fa-block-header">
          <span class="fa-kicker">成人篇・緊急轉折處置</span>
          <h3 id="choking-heading-4" class="fa-block-title">患者「失去意識、癱軟倒地」4 步驟</h3>
          <p class="fa-block-lead pres-hide">核心觀念：改以「胸部按壓 30 次」利用胸腔正壓排出異物，並於每次循環目視檢查口腔！</p>
        </div>

        <ol class="fa-grid fa-grid--2 fa-card-steps">
          ${data.unconsciousSteps
            .map(
              (s) => `
            <li class="fa-mini-card fa-mini-card--accent">
              <span class="fa-mini-num">步驟 ${s.num}</span>
              <h4>${esc(s.title)}</h4>
              ${renderDualText(s.desc, s.short, esc)}
            </li>
          `
            )
            .join('')}
        </ol>
      </section>

      <!-- ⑤ 獨立章節：肥胖者與孕婦異物哽塞 -->
      <section class="fa-block slide-section" data-slide-id="choking-special" data-slide-title="哽塞｜肥胖者與孕婦異物哽塞" aria-labelledby="choking-heading-5">
        <div class="fa-block-header">
          <span class="fa-kicker">特殊族群獨立單元・避免壓迫腹部與胎兒</span>
          <h3 id="choking-heading-5" class="fa-block-title">肥胖者與孕婦：改壓胸骨下半部</h3>
          <p class="fa-block-lead pres-hide">無法環抱上腹部或面對懷孕婦女時，推壓位置改移至胸骨下半部（兩乳頭連線中點），安全有效排除異物。</p>
        </div>

        ${renderStepList(data.specialGroup.steps, esc, 1)}

        <div class="fa-callout fa-callout--danger fa-mt-md">
          <strong>安全保護重點</strong>
          ${renderDualText(data.specialGroup.note, data.specialGroup.shortNote, esc)}
        </div>
      </section>

      <!-- ⑥ 獨立小兒①：1 歲以上兒童異物哽塞 -->
      <section id="choking-child-anchor" class="fa-block slide-section" data-slide-id="choking-child" data-slide-title="哽塞｜小兒篇①：1 歲以上兒童異物哽塞" aria-labelledby="choking-heading-6">
        <div class="fa-block-header">
          <span class="fa-kicker">獨立小兒與嬰兒篇 ①・1 歲以上兒童</span>
          <h3 id="choking-heading-6" class="fa-block-title">1 歲以上兒童：跪姿 5 背擊＋5 腹推</h3>
          <p class="fa-block-lead pres-hide">處置原則同成人重度哽塞，但施救者應採跪姿配合兒童身高並依體型調整力道。</p>
        </div>

        ${renderStepList(data.childGroup.steps, esc, 1)}
      </section>

      <!-- ⑦ 獨立小兒②：未滿 1 歲嬰兒背部拍擊 5 次＋超大 choking-infant.png -->
      <section class="fa-block slide-section" data-slide-id="choking-infant-back" data-slide-title="哽塞｜小兒篇②：嬰兒背部拍擊 5 次" aria-labelledby="choking-heading-7">
        <div class="fa-block-header">
          <span class="fa-kicker">獨立小兒與嬰兒篇 ②・未滿 1 歲嬰兒第一步</span>
          <h3 id="choking-heading-7" class="fa-block-title">未滿 1 歲嬰兒哽塞①：俯臥背部拍擊 5 次</h3>
        </div>

        <div class="fa-callout fa-callout--danger">
          <strong>嚴禁對未滿 1 歲嬰兒施行成人腹部推壓！</strong>
          <p class="pres-hide">嬰兒肝臟與腹腔器官極為脆弱，務必採「俯臥背擊 5 次 ＋ 仰臥單手掌根壓胸 5 次」交替。</p>
        </div>

        <div class="fa-media-split fa-mt-md">
          <div class="fa-media-split-text">
            ${renderStepList(data.infantBackSteps, esc, 1)}
          </div>
          <div class="fa-media-split-visual">
            ${renderSplitFigure(data.slides.infantBack, esc, '嬰兒背擊 5 次')}
          </div>
        </div>
      </section>

      <!-- ⑧ 獨立小兒③：未滿 1 歲嬰兒【單手掌根壓胸 5 次】＋純淨示範圖 choking-infant-chest.png -->
      <section class="fa-block slide-section" data-slide-id="choking-infant-chest" data-slide-title="哽塞｜小兒篇③：嬰兒單手掌根壓胸 5 次（最新指引）" aria-labelledby="choking-heading-8">
        <div class="fa-block-header">
          <span class="fa-kicker">獨立小兒與嬰兒篇 ③・2025/2026 AHA 最新指引</span>
          <h3 id="choking-heading-8" class="fa-block-title">未滿 1 歲嬰兒哽塞②：【單手掌根】壓胸 5 次</h3>
        </div>

        <div class="fa-callout fa-callout--danger">
          <strong>最新指引已取消雙手指法！清醒抱姿改用【單手掌根】</strong>
          <p class="pres-hide">單臂托抱頭低腳高時僅有一手空閒，請明確以<strong>「單手掌根」</strong>按壓兩乳頭連線正下方胸骨 5 次並目視口腔。</p>
        </div>

        <div class="fa-media-split fa-mt-md">
          <div class="fa-media-split-text">
            ${renderStepList(data.infantChestSteps, esc, 1)}
            <div class="fa-callout fa-callout--accent fa-mt-sm">
              <strong>若嬰兒失去意識：</strong>
              ${renderDualText(data.infantUnconsciousNote, data.infantUnconsciousShort, esc)}
            </div>
          </div>
          <div class="fa-media-split-visual">
            ${renderSplitFigure(data.slides.infantChest, esc, '單手掌根壓胸 5 次')}
          </div>
        </div>
      </section>

      <!-- ⑨ 專屬影片頁：臺北 e 大／消防局官方影片 EGHG6p_JcCQ ＋ 本機離線切換 ＋ 防災教育雲指引鈕 -->
      <section class="fa-block slide-section slide-section--video" data-slide-id="choking-video" data-slide-title="哽塞｜官方教學影片與本機離線播放" aria-labelledby="choking-heading-9">
        <div class="fa-block-header fa-video-slide-head">
          <div>
            <span class="fa-kicker">臺北 e 大／臺北市政府消防局官方影音 × 本機離線雙模式</span>
            <h3 id="choking-heading-9" class="fa-block-title">異物哽塞排除法官方示範影片</h3>
          </div>
          <a class="fa-btn fa-btn--secondary fa-btn--compact" href="${esc(video.nfaChannelUrl || data.video.nfaChannelUrl)}" target="_blank" rel="noopener noreferrer">
            📘 臺北市防災教育雲官方指引 ↗
          </a>
        </div>

        <div class="fa-video-slot fa-video-slot--full" data-video-slot="choking"></div>
      </section>

      <dialog class="fa-lightbox" closedby="any" aria-label="異物哽塞教材圖示放大檢視">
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

  const slotEl = containerEl.querySelector('[data-video-slot="choking"]');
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
          youtubeLabel: video.youtubeLabel,
          localSrc: video.localSrc,
          localFallbackSrc: video.localFallbackSrc || '../哈姆立克急救法_v01_1204.mp4',
          localLabel: video.localLabel,
          defaultSource: video.defaultTab
        });
        if (playerNode instanceof Node) {
          slotEl.appendChild(playerNode);
          mounted = true;
        } else if (typeof playerNode === 'string' && playerNode.trim()) {
          slotEl.innerHTML = playerNode;
          initTabs(slotEl);
          mounted = true;
        }
      } catch (err) {
        console.warn('[chokingModule] createVideoPlayer 發生錯誤，改用內建雙來源播放器：', err);
      }
    }
    if (!mounted) {
      slotEl.appendChild(renderDualFallbackPlayer(video, esc, initTabs));
    }
  }

  bindGalleryLightbox(containerEl, setupDialog, context);
}
