/**
 * 單元一：民眾版心肺復甦術（CPR）與 AED 電擊去顫（12 張清爽單焦點投影片）
 * 支援雙模式文案：一般閱讀完整詳解（.pres-hide）× 課堂投影極簡大字關鍵句（.pres-only）
 * 順序：① cpr-golden → ② cpr-chain → ③ cpr-myths → ④ cpr-steps → ⑤ cpr-breathing-dacpr
 * → ⑥ cpr-quality → ⑦ cpr-aed → ⑧ cpr-video-aed → ⑨ cpr-video-dacpr
 * → ⑩ cpr-child → ⑪ cpr-infant → ⑫ cpr-pediatric-summary
 * 遵循 CONTRACT.md 介面契約：導出 mountCprModule(containerEl, context)
 */

const DEFAULT_CPR_DATA = {
  unitTitle: '單元一：民眾版心肺復甦術（CPR）與 AED 電擊去顫',
  unitSubtitle: '黃金 4 分鐘內能救他的人，只有身邊的你——先完整學會成人民眾版流程，最後獨立補充兒童與嬰兒差異',
  sources: [
    '臺北市政府消防局 2026 基本救命術公版教材',
    '內政部消防署 DA-CPR 線上指導教材',
    '2025/2026 最新民眾版嬰幼兒急救指引'
  ],
  purpose: {
    enName: 'Cardiopulmonary Resuscitation',
    summary:
      '有效的 CPR 藉由胸外按壓形成暫時性體外人工循環，將氧氣與血液持續運送至腦部與心肌，減緩細胞缺氧死亡速度，大幅提高存活機率並降低成為植物人的風險。',
    short: '以胸外按壓維持腦部與心臟供氧，大幅提升存活率、降低成為植物人風險。'
  },
  goldenTimeline: [
    {
      badge: '關鍵起點',
      time: '0–4 分鐘',
      title: '黃金搶救期（電擊成功率 3 倍）',
      desc: '心臟停止後 4 分鐘內，腦部與器官組織尚能忍受缺氧傷害；立即開始高品質 CPR，電擊救活成功率較未施作 CPR 者高出 3 倍。',
      short: '立即壓胸，電擊救活率高出 3 倍！',
      tone: 'danger'
    },
    {
      badge: '現實落差',
      time: '平均 6–8 分鐘',
      title: '救護車抵達現場所需時間',
      desc: '一般救護車平均需 6–8 分鐘抵達（臺北市平均約 4 分鐘，若遇轄區出勤滿載跨區支援或尖峰塞車，可能長達 20 餘分鐘）。等待期間唯有現場民眾能填補空窗。',
      short: '救護車到達前，唯有身邊的你！',
      tone: 'info'
    },
    {
      badge: '不可逆風險',
      time: '10 分鐘以上',
      title: '腦細胞與心肌嚴重受損',
      desc: '缺氧逾 10 分鐘搶救難度劇增，即使救回亦可能留有永久神經學失能；但實務上仍存在存活可能，切勿輕言放棄急救。',
      short: '缺氧受損劇增，但絕不放棄急救！',
      tone: 'warning'
    }
  ],
  chainOfSurvival: [
    { step: 1, title: '儘早求救', detail: '立即撥打 119 啟動緊急醫療網', short: '立即撥打 119', bystander: true },
    { step: 2, title: '儘早高品質 CPR', detail: '立刻持續胸外按壓，維持腦部與心臟血流', short: '立刻持續壓胸', bystander: true },
    { step: 3, title: '儘早 AED 去顫', detail: '快速取得並使用 AED 電擊除顫', short: '快速電擊除顫', bystander: true },
    { step: 4, title: '救護人員接手送醫', detail: '119 救護車到場接手並護送至醫院搶救', short: '119 接手送醫', bystander: false },
    { step: 5, title: '復甦後醫療照護', detail: '醫院端整合性重症醫療照護', short: '醫院重症照護', bystander: false },
    { step: 6, title: '復健與復原', detail: '後續神經與生活功能復健回歸', short: '後續復健回歸', bystander: false }
  ],
  myths: [
    {
      id: 'infection',
      icon: '🛡️',
      question: '迷思一：不知道患者有什麼疾病，怕被感染？',
      shortQ: '怕被傳染疾病？',
      verdict: '單純壓胸接觸不會傳染！',
      answer:
        '常見經由血液、體液傳染之疾病（B 型肝炎、C 型肝炎、愛滋病）主要途徑為不安全性行為、共用針頭及針扎。除非施救者手部接觸部位剛好有開放性傷口，否則單純胸外按壓接觸不會傳染。',
      short: '無開放傷口，單純壓胸不會傳染 B/C 肝或愛滋。'
    },
    {
      id: 'ribs',
      icon: '🦴',
      question: '迷思二：用力壓胸把肋骨壓斷怎麼辦？',
      shortQ: '怕壓斷肋骨？',
      verdict: '肋骨骨折遠比不上死亡，絕對不能停！',
      answer:
        '按壓胸部正中央（兩乳頭連線中點之胸骨）需足夠力道才能擠壓心臟，過程中肋軟骨斷裂相當常見。正確按壓胸骨正中央時，肋軟骨斷裂極少傷及內臟，病人存活出院後可自行復原；一旦放棄按壓即等同終止生命。',
      short: '極少傷及內臟且會癒合；停壓等同放棄生命。'
    },
    {
      id: 'alive',
      icon: '🙋',
      question: '迷思三：萬一對方其實還活著，怕壓錯活人？',
      shortQ: '怕壓錯活人？',
      verdict: '活人被壓胸會立刻表現痛苦與反抗！',
      answer:
        '只要對象不是長期臥床原本即對痛覺無反應的患者，活人一接受 CPR 壓胸，臉部會立刻出現痛苦表情、手腳明顯推擋反抗。若壓胸時毫無反應，代表患者極可能已心肺功能停止。',
      short: '活人一壓立刻痛苦反抗；毫無反應就必須繼續壓。'
    },
    {
      id: 'legal',
      icon: '⚖️',
      question: '迷思四：萬一沒救活，會不會被告或有法律責任？',
      shortQ: '沒救活怕被告？',
      verdict: '緊急醫療救護法第 14-2 條明文免責！',
      answer:
        '《緊急醫療救護法》第 14-2 條：「救護人員以外之人，為免除他人生命之急迫危險，使用緊急救護設備或施予急救措施者，適用民法、刑法緊急避難免責之規定。」法律全力保護熱心施救的民眾。',
      short: '《緊急醫療救護法》第 14-2 條民刑免責保護。'
    }
  ],
  steps: [
    {
      code: '先確認',
      title: '確認環境安全',
      detail: '急救前先觀察周遭車流、電源、火源或危險物，務必確認自身與傷病患皆處於安全環境。',
      short: '先確認四周安全，避免自身陷入危險。'
    },
    {
      code: '叫',
      title: '確認患者反應',
      detail: '先大聲呼喚患者，若無回應再以雙手輕拍患者雙肩確認意識。',
      short: '大聲呼喚並雙手輕拍患者雙肩。'
    },
    {
      code: '叫',
      title: '求救 119 並設法取得 AED',
      detail: '只要沒有反應就立即用「自己的手機」撥打 119（免付費）並開啟擴音；同時請旁人或由 119 執勤員聯繫鄰近場所管理員送來 AED。',
      short: '自己手機撥 119 開擴音，設法取得 AED。'
    },
    {
      code: '壓',
      title: '手放腹部檢查呼吸 → 立即壓胸',
      detail: '將手放在患者「腹部（肚子）」感受起伏，並同時觀察胸腹有無正常規律起伏；若無呼吸或呈「瀕死式呼吸」，立即移至硬平面（不墊枕頭；搬不動就先拿掉枕頭直接壓）開始持續胸外按壓。',
      short: '手放腹部評估呼吸；無正常呼吸即在硬平面壓胸。'
    },
    {
      code: '電',
      title: '使用 AED「開、貼、插、電」',
      detail: 'AED 抵達後立即開機聽語音操作；分析與電擊時勿碰觸患者，電擊完畢「立刻」接續壓胸，持續 2 分鐘至下次分析。',
      short: '開機聽語音操作，電擊後立刻繼續壓胸！'
    }
  ],
  agonalBreathing: {
    title: '辨識「瀕死式呼吸」（Agonal Breathing）',
    stat: '約 40% 心臟驟停患者第一時間會出現瀕死式呼吸',
    checkTip: '將手放在患者「腹部（肚子）」感受上下起伏，並同時觀察胸腹是否有正常規律起伏。',
    shortCheckTip: '手放「腹部（肚子）」感受起伏並觀察胸腹。',
    signs: [
      '胸腹沒有正常規律起伏',
      '張口抽氣、像魚離水般喘動',
      '呼吸異常緩慢、微弱若有似無',
      '常伴隨異常打呼或喘鳴聲'
    ],
    action: '只要「不確定有沒有呼吸」或屬於慢的不正常呼吸，一律視同沒有正常呼吸，立刻開始壓胸！',
    shortAction: '不確定或慢的不正常呼吸 → 立刻壓胸！'
  },
  daCpr: {
    title: 'DA-CPR：119 線上指導急救',
    points: [
      {
        full: '叫患者沒有反應時，立即用「自己的手機」撥打 119（完全免費），省去從市話來回評估與回撥的寶貴時間。',
        short: '用「自己手機」免付費直撥 119，搶黃金時間。'
      },
      {
        full: '接通後立刻點選螢幕喇叭圖示「開啟擴音」，將手機放於患者身旁，一邊聽 119 執勤員口令一邊雙手壓胸。',
        short: '立刻按「擴音」放身旁，解放雙手壓胸。'
      },
      {
        full: '119 執勤員會同步派遣救護車前往現場，並一路線上陪伴指導壓胸，直到救護人員到場接手。',
        short: '119 同步派車並全程線上陪伴到接手。'
      },
      {
        full: '若使用市話報案，119 可快速定位地址並詢問手機號碼回撥指導。',
        short: '市話可定位地址，119 再以手機回撥指導。'
      }
    ]
  },
  qualityCpr: {
    chant: '兩乳連線 壓胸骨｜每秒 2 下 用力壓｜壓胸回彈 莫中斷',
    cards: [
      {
        label: '快快壓',
        metric: '100–120 次／分',
        sub: '約每秒 2 下（110 BPM）',
        desc: '保持每分鐘 100–120 次穩定按壓節拍，建議直接開啟本頁 110 BPM 節拍器反覆練習節奏。'
      },
      {
        label: '用力壓',
        metric: '深度 5–6 公分',
        sub: '手肘打直垂直下壓',
        desc: '雙手交疊掌根置於兩乳頭連線與胸骨中點，手肘打直，雙肩與手掌呈倒三角形垂直下壓。'
      },
      {
        label: '胸回彈',
        metric: '完全回彈',
        sub: '掌根不離按壓點',
        desc: '確保每次下壓後胸廓完全回彈至原位，但掌根不離開按壓點，讓心臟得以重新充血。'
      },
      {
        label: '莫中斷',
        metric: '連續不中斷',
        sub: '多人每 2 分鐘輪替',
        desc: '除 AED 語音指示分析心律／電擊外，持續壓胸不中斷；多人現場時可每 2 分鐘輪替維持品質。'
      }
    ]
  },
  aedSteps: [
    {
      key: '開',
      title: '打開電源',
      desc: '按下電源鍵或掀開上蓋自動開機，全程依 AED 語音指示進行。',
      short: '開機或掀蓋，全程聽語音操作。'
    },
    {
      key: '貼',
      title: '貼妥電擊貼片',
      desc: '右上貼片貼於「右胸前鎖骨下方」；左下貼片貼於「左乳房外側，貼片中線對齊左腋中線（左腋窩正下方側邊）」。快答：胸口潮濕先擦乾、避開明顯隆起之心律調節器與藥貼、女性免脫內衣微調即可。',
      short: '右鎖骨下＋左腋中線；擦乾、避調節器與藥貼、免脫內衣。'
    },
    {
      key: '插',
      title: '確認插頭插入',
      desc: '確認貼片導線插頭已穩固插入主機插孔（部分機型為預先接妥）。',
      short: '確認貼片插頭已穩固插入。'
    },
    {
      key: '電',
      title: '分析心律並電擊',
      desc: '語音提示「不要碰觸病患」時暫停壓胸（勿離太遠）；若建議電擊，高喊「大家都離開」確認無人接觸後按下電擊鈕。電擊後立刻繼續 CPR 2 分鐘！',
      short: '分析與電擊勿碰患者；電完立刻續壓 2 分鐘！'
    }
  ],
  stopConditions: [
    {
      title: '恢復自然呼吸與循環',
      desc: '壓胸時若患者出現痛苦表情或手部推擋才暫停檢查；確認胸腹有正常規律起伏才算恢復。'
    },
    {
      title: '119 救護人員接手',
      desc: '持續壓胸直到 119 救護人員抵達現場接棒交接為止。'
    },
    {
      title: '施救者筋疲力盡',
      desc: '單人施救且體力完全耗盡無法繼續（多人現場時應每 2 分鐘輪流按壓）。'
    }
  ],
  pediatricSection: {
    child: {
      title: '兒童 CPR（1 歲至青春期）',
      badge: '單手或雙手掌根',
      points: [
        { full: '確認意識與呼吸：呼喚並輕拍肩膀，將手放在兒童腹部（肚子）感受起伏並同時觀察胸腹。', short: '拍肩呼喚，手放腹部評估呼吸。' },
        { full: '手機開擴音打 119：無正常呼吸立即用自己手機撥打 119 並開啟擴音，一邊聽線上指導一邊壓胸。', short: '手機開擴音撥 119，邊聽指導邊壓。' },
        { full: '按壓位置：兩乳頭連線正中間之胸骨。', short: '按壓位置：兩乳頭連線正中間。' },
        { full: '按壓手法：依兒童體型以「單手掌根」或「雙手交疊掌根」垂直下壓。', short: '按壓手法：單手或雙手掌根。' },
        { full: '按壓深度與速率：約胸廓厚度 1/3（約 5 公分），每分鐘 100–120 次（每秒約 2 下）、每次完全回彈。', short: '深度 1/3（約 5 公分），每分鐘 100–120 次。' }
      ]
    },
    infant: {
      title: '嬰兒 CPR（未滿 1 歲）',
      badge: '已取消雙手指法',
      points: [
        { full: '確認意識與呼吸：輕拍嬰兒腳掌（足底）並大聲呼喚，切勿劇烈搖晃；將手放在嬰兒腹部（肚子）感受起伏並觀察胸腹。', short: '輕拍腳掌不搖晃，手放腹部看呼吸。' },
        { full: '手機開擴音打 119：無正常呼吸時直接用自己手機撥打 119 並開啟擴音（不必離開嬰兒身旁），聽從線上指導立即壓胸。', short: '手機開擴音打 119，不必離開嬰兒。' },
        { full: '按壓位置：兩乳頭連線中點「正下方」胸骨（避開胸骨最下緣）。', short: '位置：兩乳頭連線中點「正下方」。' },
        { full: '最新 AHA 按壓手法：首選「雙拇指環抱胸廓法」；若單人無法環抱胸廓，改用「單手掌根按壓法」（已正式取消雙手指／兩指法）。', short: '手法：雙拇指環抱（首選）或單手掌根。' },
        { full: '按壓深度與速率：約胸廓厚度 1/3（約 4 公分），每分鐘 100–120 次、每次完全回彈。', short: '深度 1/3（約 4 公分），100–120 次/分。' }
      ]
    },
    aedRule: {
      title: '兒童與嬰兒 AED「前後貼法」要訣',
      desc: '優先使用兒科貼片或兒童能量衰減鑰匙；若現場僅有一般成人貼片，兒童／嬰兒胸口面積較小、貼片絕不可互相重疊，請改採「前胸正中央 ＋ 後背兩肩胛骨之間」的前後貼法（可對照 AED 人體貼片右圖示意），並全程遵照語音指示操作。',
      short: '優先用兒科貼片；僅有成人貼片且易重疊時，改採「前胸正中央 ＋ 後背肩胛間」前後貼法！'
    }
  },
  slides: {
    chain: {
      src: 'assets/slides/cpr-chain.png',
      title: 'OHCA 生命之鏈 6 環',
      caption: '前 3 環靠現場民眾執行（叫 119、高品質 CPR、AED 電擊），決定存活關鍵。'
    },
    steps: {
      src: 'assets/slides/cpr-steps.png',
      title: '成人民眾版「叫叫壓電」流程',
      caption: '確認環境安全 → 叫（反應）→ 叫（119 開擴音＋取 AED）→ 壓（手放腹部評估呼吸後壓胸）→ 電（AED）。'
    },
    posture: {
      src: 'assets/slides/cpr-posture.png',
      title: '成人高品質胸外按壓姿勢與位置',
      caption: '兩乳頭連線中點、手肘打直、雙肩與手掌呈倒三角形垂直下壓 5–6 公分，每分鐘 100–120 次。'
    },
    aedHuman: {
      src: 'assets/slides/aed-pads-human.png',
      title: 'AED 人體電擊貼片（左：成人／右：兒童前後貼法）',
      caption: '左圖成人：右上鎖骨下、左下左乳外側對齊左腋中線（左腋窩正下方側邊），潮濕先擦乾並避開心律調節器與藥貼；右圖兒童：前胸正中央＋後背兩肩胛骨間。'
    },
    pediatric: {
      src: 'assets/slides/cpr-pediatric.png',
      title: '兒童 CPR 按壓位置與姿勢（1 歲至青春期）',
      caption: '兒童按壓兩乳頭連線中間，以單手或雙手掌根垂直下壓約胸廓厚度 1/3（約 5 公分）。'
    },
    infant2Thumb: {
      src: 'assets/slides/cpr-infant-2thumb.png',
      title: '最新指引：嬰兒雙拇指環抱胸廓法（首選）',
      caption: '最新 2025/2026 AHA 指引已取消雙手指法！嬰兒請改採「雙拇指環抱胸廓法」或「單手掌根按壓法」按壓兩乳頭連線正下方胸骨約 4 公分。'
    }
  },
  video: {
    id: 'cpr-official-video',
    title: '民眾版 CPR＋AED 官方教學影片（衛生福利部／臺北市 2026 公版第 27 頁指定）',
    description: '臺北市 2026 基本救命術公版教材第 27 頁 QR Code 指定課後複習影片，完整示範叫叫壓電步驟、胸外按壓姿勢與 AED 操作要領。',
    sourceLabel: '臺北市 2026 公版教材第 27 頁指定（衛生福利部官方頻道）',
    youtubeId: 'CKqW5FScAD8',
    youtubeUrl: 'https://www.youtube.com/watch?v=CKqW5FScAD8',
    fallbackSearchUrl: 'https://www.youtube.com/watch?v=CKqW5FScAD8'
  },
  daCprVideo: {
    id: 'cpr-dacpr-video',
    title: '內政部消防署 DA-CPR（線上指導 CPR）官方宣導影片',
    description: '示範撥打 119 並開啟手機擴音後，119 執勤員如何在電話線上即時指導報案者辨識呼吸與執行高品質胸外按壓，同步派遣救護車。',
    sourceLabel: '內政部消防署官方頻道',
    youtubeId: 'QdFlxrXaaxQ',
    youtubeUrl: 'https://www.youtube.com/watch?v=QdFlxrXaaxQ',
    fallbackSearchUrl: 'https://www.youtube.com/watch?v=QdFlxrXaaxQ'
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

function renderDualList(items, esc) {
  return items
    .map((item) => {
      if (typeof item === 'string') return `<li>${esc(item)}</li>`;
      return `<li><span class="pres-hide">${esc(item.full)}</span><span class="pres-only">${esc(item.short)}</span></li>`;
    })
    .join('');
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

// 僅允許臺北市政府消防局／臺北e大、內政部消防署與臺北市 2026 公版指定官方來源
const ALLOWED_OFFICIAL_SOURCE_RE = /臺北|台北|內政部消防署|消防署|衛生福利部|衛福部|CKqW5FScAD8|QdFlxrXaaxQ|ztEZ9B298FY/i;

function isAllowedOfficialVideo(item) {
  if (!item || typeof item !== 'object') return false;
  const checkStr = `${item.title || ''} ${item.source || ''} ${item.channel || ''} ${item.youtubeId || ''} ${item.url || ''}`;
  return ALLOWED_OFFICIAL_SOURCE_RE.test(checkStr);
}

function resolveVideoFromFacts(facts, keys, fallbackVideo, preferredId = '') {
  if (!facts || typeof facts !== 'object') return fallbackVideo;
  const pools = [];
  if (Array.isArray(facts.videos)) pools.push(...facts.videos);
  if (facts.videos && typeof facts.videos === 'object' && !Array.isArray(facts.videos)) {
    Object.entries(facts.videos).forEach(([k, v]) => {
      if (v && typeof v === 'object') pools.push({ _key: k, ...v });
    });
  }
  if (Array.isArray(facts.officialVideos)) pools.push(...facts.officialVideos);
  if (facts.cpr?.video) pools.push(facts.cpr.video);
  if (Array.isArray(facts.cpr?.videos)) pools.push(...facts.cpr.videos);

  const safePools = pools.filter(isAllowedOfficialVideo);

  let found = null;
  if (preferredId) {
    found = safePools.find((item) => extractYoutubeId(item.youtubeId || item.videoId || item.url || item.youtubeUrl) === preferredId);
  }
  if (!found) {
    found = safePools.find((item) => {
      const hay = `${item._key || ''} ${item.id || ''} ${item.unit || ''} ${item.category || ''} ${item.title || ''}`.toLowerCase();
      return keys.some((k) => hay.includes(k));
    });
  }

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
  const watchUrl = video.youtubeUrl || (ytId ? `https://www.youtube.com/watch?v=${ytId}` : video.fallbackSearchUrl);

  wrap.innerHTML = `
    <div class="fa-video-header">
      <div>
        <span class="fa-badge fa-badge--info">${esc(video.sourceLabel || '官方教學影片')}</span>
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
            <p>請點擊上方按鈕開啟官方 YouTube 頻道觀看完整教學影片。</p>
          </div>`
    }
  `;
  return wrap;
}

function mountVideoIntoSlot(slotEl, videoOptions, context, esc) {
  if (!slotEl) return;
  if (typeof context?.createVideoPlayer === 'function') {
    try {
      const el = context.createVideoPlayer({
        id: videoOptions.id,
        title: videoOptions.title,
        description: videoOptions.description,
        youtubeId: videoOptions.youtubeId,
        youtubeUrl: videoOptions.youtubeUrl,
        youtubeSource: videoOptions.sourceLabel,
        youtubeLabel: videoOptions.youtubeLabel || '官方 YouTube 影片',
        localSrc: videoOptions.localSrc || '',
        localFallbackSrc: videoOptions.localFallbackSrc || '',
        localLabel: videoOptions.localLabel || '本機離線影片',
        defaultSource: videoOptions.defaultTab || 'youtube'
      });
      if (el instanceof Node) {
        slotEl.appendChild(el);
        return;
      }
      if (typeof el === 'string' && el.trim()) {
        slotEl.innerHTML = el;
        return;
      }
    } catch (err) {
      console.warn('[cprModule] createVideoPlayer 發生錯誤，改用內建播放器保底：', err);
    }
  }
  slotEl.appendChild(renderFallbackVideoPlayer(videoOptions, esc));
}

function bindGalleryLightbox(rootEl, setupLightDismissDialog, context) {
  if (typeof context?.openLightbox === 'function') return;
  const dialog = rootEl.querySelector('dialog.fa-lightbox');
  if (!dialog) return;
  if (typeof setupLightDismissDialog === 'function') {
    setupLightDismissDialog(dialog);
  } else {
    fallbackLightDismissDialog(dialog);
  }
  const imgEl = dialog.querySelector('.fa-lightbox-img');
  const titleEl = dialog.querySelector('.fa-lightbox-title');
  const captionEl = dialog.querySelector('.fa-lightbox-caption');
  const closeBtn = dialog.querySelector('.fa-lightbox-close');

  closeBtn?.addEventListener('click', () => dialog.close());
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

export function mountCprModule(containerEl, context = {}) {
  if (!containerEl) return;
  const esc = typeof context.escapeHtml === 'function' ? context.escapeHtml : defaultEscapeHtml;
  const setupDialog = typeof context.setupLightDismissDialog === 'function' ? context.setupLightDismissDialog : fallbackLightDismissDialog;

  const data = DEFAULT_CPR_DATA;
  const video = resolveVideoFromFacts(context.facts, ['cpr-aed', '民眾版cpr', 'cpr'], data.video, 'CKqW5FScAD8');
  const daCprVideo = resolveVideoFromFacts(context.facts, ['da-cpr', 'dacpr', '線上指導'], data.daCprVideo, 'QdFlxrXaaxQ');

  containerEl.innerHTML = `
    <div class="fa-unit fa-unit--cpr">
      <!-- ① 黃金 4 分鐘關鍵時間窗 -->
      <section class="fa-block slide-section" data-slide-id="cpr-golden" data-slide-title="CPR｜黃金 4 分鐘關鍵時間窗" aria-labelledby="cpr-heading-1">
        <header class="fa-unit-header">
          <div class="fa-unit-eyebrow">UNIT 01 · 民眾版心肺復甦術與電擊去顫（成人篇）</div>
          <h2 id="cpr-heading-1" class="fa-unit-title">${esc(data.unitTitle)}</h2>
          <p class="fa-unit-subtitle">${esc(data.unitSubtitle)}</p>
          <div class="fa-source-chips">
            ${data.sources.map((s) => `<span class="fa-chip">教材依據：${esc(s)}</span>`).join('')}
          </div>
          <div class="fa-unit-quick-jump fa-mt-sm">
            <a class="fa-btn fa-btn--outline fa-btn--compact" href="#cpr-child-anchor">
              👶 家長／保母複習：跳至小兒篇 ↓
            </a>
          </div>
        </header>

        <div class="fa-block-header">
          <span class="fa-kicker">黃金時間窗・你就是關鍵</span>
          <h3 class="fa-block-title">黃金 4 分鐘 vs 救護車抵達時間</h3>
        </div>

        <div class="fa-callout fa-callout--secondary">
          <strong>什麼是 CPR<span class="pres-hide">（${esc(data.purpose.enName)}）</span>？</strong>
          ${renderDualText(data.purpose.summary, data.purpose.short, esc)}
        </div>

        <div class="fa-grid fa-grid--3 fa-mt-md">
          ${data.goldenTimeline
            .map(
              (item) => `
            <article class="fa-stat-card fa-stat-card--${esc(item.tone)}">
              <span class="fa-badge fa-badge--${esc(item.tone)}">${esc(item.badge)}</span>
              <div class="fa-stat-number">${esc(item.time)}</div>
              <h4 class="fa-stat-title">${esc(item.title)}</h4>
              ${renderDualText(item.desc, item.short, esc, 'p', 'fa-stat-desc')}
            </article>
          `
            )
            .join('')}
        </div>
      </section>

      <!-- ② OHCA 生命之鏈 6 環＋超大 cpr-chain.png -->
      <section class="fa-block slide-section" data-slide-id="cpr-chain" data-slide-title="CPR｜OHCA 生命之鏈 6 環" aria-labelledby="cpr-heading-2">
        <div class="fa-block-header">
          <div class="fa-chain-head">
            <div>
              <span class="fa-kicker">環環相扣的救命行動</span>
              <h3 id="cpr-heading-2" class="fa-block-title">OHCA 院外心跳停止「生命之鏈 6 環」</h3>
            </div>
            <span class="fa-badge fa-badge--danger">前 3 環靠現場民眾執行</span>
          </div>
        </div>

        <div class="fa-media-split">
          <div class="fa-media-split-text">
            <ol class="fa-chain-list">
              ${data.chainOfSurvival
                .map(
                  (link) => `
                <li class="fa-chain-item ${link.bystander ? 'fa-chain-item--bystander' : 'fa-chain-item--ems'}">
                  <span class="fa-chain-num" aria-hidden="true">${link.step}</span>
                  <div class="fa-chain-body">
                    <span class="fa-chain-role">${link.bystander ? '民眾關鍵環節' : '119 與醫院接手'}</span>
                    <strong class="fa-chain-title">${esc(link.title)}</strong>
                    ${renderDualText(link.detail, link.short, esc, 'p', 'fa-chain-detail')}
                  </div>
                </li>
              `
                )
                .join('')}
            </ol>
          </div>
          <div class="fa-media-split-visual">
            ${renderSplitFigure(data.slides.chain, esc, '生命之鏈圖解')}
          </div>
        </div>
      </section>

      <!-- ③ 四大心理障礙與緊急醫療救護法第 14-2 條免責 -->
      <section class="fa-block slide-section" data-slide-id="cpr-myths" data-slide-title="CPR｜四大心理障礙與法律免責" aria-labelledby="cpr-heading-3">
        <div class="fa-block-header">
          <span class="fa-kicker">破除恐懼・放心伸出援手</span>
          <h3 id="cpr-heading-3" class="fa-block-title">四大心理障礙破解與法律免責</h3>
          <p class="fa-block-lead pres-hide">一次破解四大心理顧慮，《緊急醫療救護法》第 14-2 條與科學實證都是你安心救人的後盾。</p>
        </div>

        <div class="fa-grid fa-grid--2">
          ${data.myths
            .map(
              (m) => `
            <article class="fa-myth-card" data-myth-id="${esc(m.id)}">
              <div class="fa-myth-top">
                <span class="fa-myth-icon" aria-hidden="true">${m.icon}</span>
                <h4 class="fa-myth-q">
                  <span class="pres-hide">${esc(m.question)}</span>
                  <span class="pres-only">${esc(m.shortQ)}</span>
                </h4>
              </div>
              <div class="fa-myth-verdict">
                <span class="fa-badge fa-badge--success">正確觀念</span>
                <strong>${esc(m.verdict)}</strong>
              </div>
              ${renderDualText(m.answer, m.short, esc, 'p', 'fa-myth-answer')}
            </article>
          `
            )
            .join('')}
        </div>
      </section>

      <!-- ④ 成人民眾版叫叫壓電步驟＋超大 cpr-steps.png -->
      <section class="fa-block slide-section" data-slide-id="cpr-steps" data-slide-title="CPR｜成人民眾版叫叫壓電步驟" aria-labelledby="cpr-heading-4">
        <div class="fa-block-header">
          <span class="fa-kicker">成人民眾版標準行動流程</span>
          <h3 id="cpr-heading-4" class="fa-block-title">成人心肺復甦術：「確認安全・叫・叫・壓・電」</h3>
        </div>

        <div class="fa-media-split">
          <div class="fa-media-split-text">
            <ol class="fa-steps">
              ${data.steps
                .map(
                  (s, i) => `
                <li class="fa-step-item">
                  <div class="fa-step-marker">
                    <span class="fa-step-index">${i + 1}</span>
                    <span class="fa-step-code">${esc(s.code)}</span>
                  </div>
                  <div class="fa-step-content">
                    <h4 class="fa-step-title">${esc(s.title)}</h4>
                    ${renderDualText(s.detail, s.short, esc, 'p', 'fa-step-desc')}
                  </div>
                </li>
              `
                )
                .join('')}
            </ol>
          </div>
          <div class="fa-media-split-visual">
            ${renderSplitFigure(data.slides.steps, esc, '叫叫壓電流程')}
          </div>
        </div>
      </section>

      <!-- ⑤ 手放腹部評估呼吸／瀕死式呼吸＋DA-CPR 119 線上指導開擴音 -->
      <section class="fa-block slide-section" data-slide-id="cpr-breathing-dacpr" data-slide-title="CPR｜腹部評估呼吸、瀕死式呼吸與 DA-CPR" aria-labelledby="cpr-heading-5">
        <div class="fa-block-header">
          <span class="fa-kicker">判斷呼吸與 119 即時後援</span>
          <h3 id="cpr-heading-5" class="fa-block-title">腹部評估呼吸、瀕死式呼吸與 DA-CPR 開擴音</h3>
        </div>

        <div class="fa-grid fa-grid--2">
          <article class="fa-alert-panel fa-alert-panel--danger">
            <span class="fa-badge fa-badge--danger">最常見誤判陷阱（佔 40%）</span>
            <h4 class="fa-panel-title">${esc(data.agonalBreathing.title)}</h4>
            <p class="fa-highlight-stat pres-hide">${esc(data.agonalBreathing.stat)}</p>
            <p class="fa-panel-note">
              <strong>評估手法：</strong>
              <span class="pres-hide">${esc(data.agonalBreathing.checkTip)}</span>
              <span class="pres-only">${esc(data.agonalBreathing.shortCheckTip)}</span>
            </p>
            <ul class="fa-check-list">
              ${data.agonalBreathing.signs.map((sign) => `<li>${esc(sign)}</li>`).join('')}
            </ul>
            <div class="fa-panel-footer">
              <span class="pres-hide">${esc(data.agonalBreathing.action)}</span>
              <span class="pres-only">${esc(data.agonalBreathing.shortAction)}</span>
            </div>
          </article>

          <article class="fa-alert-panel fa-alert-panel--secondary">
            <span class="fa-badge fa-badge--info">119 即時後援</span>
            <h4 class="fa-panel-title">${esc(data.daCpr.title)}</h4>
            <ul class="fa-check-list fa-check-list--info">
              ${renderDualList(data.daCpr.points, esc)}
            </ul>
            <div class="fa-speaker-callout">
              <span class="fa-speaker-icon" aria-hidden="true">🔊</span>
              <div>
                <strong>關鍵動作：手機立刻按「擴音」</strong>
                <p>放於患者身旁，解放雙手跟著 119 壓胸！</p>
              </div>
            </div>
          </article>
        </div>
      </section>

      <!-- ⑥ 成人高品質 CPR 四大口訣＋超大 cpr-posture.png -->
      <section class="fa-block slide-section" data-slide-id="cpr-quality" data-slide-title="CPR｜成人高品質 CPR 四大口訣與姿勢" aria-labelledby="cpr-heading-6">
        <div class="fa-block-header">
          <span class="fa-kicker">成人按壓技術標準</span>
          <h3 id="cpr-heading-6" class="fa-block-title">成人高品質 CPR 四大口訣與按壓姿勢</h3>
        </div>

        <div class="fa-chant-banner" role="note">
          <span class="fa-chant-label">公版口訣</span>
          <p class="fa-chant-text">${esc(data.qualityCpr.chant)}</p>
          <a href="#mount-metronome" data-action="open-metronome" class="fa-btn fa-btn--light">開啟 110 BPM 節拍器 ♪</a>
        </div>

        <div class="fa-media-split fa-mt-md">
          <div class="fa-media-split-text">
            <div class="fa-grid fa-grid--2">
              ${data.qualityCpr.cards
                .map(
                  (c) => `
                <article class="fa-mantra-card">
                  <div class="fa-mantra-keyword">${esc(c.label)}</div>
                  <div class="fa-mantra-metric">${esc(c.metric)}</div>
                  <div class="fa-mantra-sub">${esc(c.sub)}</div>
                  <p class="fa-mantra-desc pres-hide">${esc(c.desc)}</p>
                </article>
              `
                )
                .join('')}
            </div>
          </div>
          <div class="fa-media-split-visual">
            ${renderSplitFigure(data.slides.posture, esc, '成人按壓姿勢')}
          </div>
        </div>
      </section>

      <!-- ⑦ AED 開貼插電＋超大 aed-pads-human.png＋停止 CPR 時機 -->
      <section class="fa-block slide-section" data-slide-id="cpr-aed" data-slide-title="CPR｜AED 開貼插電與停止時機" aria-labelledby="cpr-heading-7">
        <div class="fa-block-header">
          <span class="fa-kicker">電擊去顫與停止條件</span>
          <h3 id="cpr-heading-7" class="fa-block-title">AED「開・貼・插・電」與停止 CPR 時機</h3>
        </div>

        <div class="fa-media-split">
          <div class="fa-media-split-text">
            <div class="fa-aed-grid">
              ${data.aedSteps
                .map(
                  (a) => `
                <article class="fa-aed-card">
                  <span class="fa-aed-key">${esc(a.key)}</span>
                  <div>
                    <h4 class="fa-aed-title">${esc(a.title)}</h4>
                    ${renderDualText(a.desc, a.short, esc, 'p', 'fa-aed-desc')}
                  </div>
                </article>
              `
                )
                .join('')}
            </div>

            <div class="fa-stop-box fa-mt-md">
              <h4 class="fa-subheading">何時才可以停止 CPR？</h4>
              <div class="fa-grid fa-grid--3">
                ${data.stopConditions
                  .map(
                    (item, idx) => `
                  <article class="fa-mini-card">
                    <span class="fa-mini-num">條件 ${idx + 1}</span>
                    <h5>${esc(item.title)}</h5>
                    <p class="pres-hide">${esc(item.desc)}</p>
                  </article>
                `
                  )
                  .join('')}
              </div>
            </div>
          </div>
          <div class="fa-media-split-visual">
            ${renderSplitFigure(data.slides.aedHuman, esc, 'AED 人體貼片')}
          </div>
        </div>
      </section>

      <!-- ⑧ 專屬影片頁：民眾版 CPR+AED（CKqW5FScAD8） -->
      <section class="fa-block slide-section slide-section--video" data-slide-id="cpr-video-aed" data-slide-title="CPR｜官方影片：民眾版 CPR+AED" aria-labelledby="cpr-heading-8">
        <div class="fa-block-header">
          <span class="fa-kicker">臺北市 2026 公版第 27 頁指定官方影片</span>
          <h3 id="cpr-heading-8" class="fa-block-title">官方教學影片：民眾版 CPR＋AED 示範</h3>
        </div>
        <div class="fa-video-slot fa-video-slot--full" data-video-slot="cpr"></div>
      </section>

      <!-- ⑨ 專屬影片頁：內政部消防署 DA-CPR（QdFlxrXaaxQ） -->
      <section class="fa-block slide-section slide-section--video" data-slide-id="cpr-video-dacpr" data-slide-title="CPR｜官方影片：內政部消防署 DA-CPR" aria-labelledby="cpr-heading-9">
        <div class="fa-block-header">
          <span class="fa-kicker">內政部消防署官方宣導影片</span>
          <h3 id="cpr-heading-9" class="fa-block-title">官方宣導影片：119 線上指導 DA-CPR</h3>
        </div>
        <div class="fa-video-slot fa-video-slot--full" data-video-slot="cpr-dacpr"></div>
      </section>

      <!-- ⑩ 獨立小兒篇①：1 歲至青春期兒童 CPR＋超大 cpr-pediatric.png -->
      <section id="cpr-child-anchor" class="fa-block slide-section" data-slide-id="cpr-child" data-slide-title="CPR｜小兒篇①：兒童 CPR（1 歲至青春期）" aria-labelledby="cpr-heading-10">
        <div class="fa-block-header">
          <span class="fa-kicker">獨立小兒與嬰兒篇 ①・1 歲至青春期</span>
          <h3 id="cpr-heading-10" class="fa-block-title">兒童 CPR：單手或雙手掌根按壓</h3>
          <p class="fa-block-lead pres-hide">熟悉成人流程後，針對 1 歲以上兒童依體型選擇單手或雙手掌根按壓兩乳頭連線中間。</p>
        </div>

        <div class="fa-media-split">
          <div class="fa-media-split-text">
            <article class="fa-mini-card">
              <div class="fa-age-head">
                <h4>${esc(data.pediatricSection.child.title)}</h4>
                <span class="fa-badge fa-badge--info">${esc(data.pediatricSection.child.badge)}</span>
              </div>
              <ul class="fa-check-list fa-mt-sm">
                ${renderDualList(data.pediatricSection.child.points, esc)}
              </ul>
            </article>
          </div>
          <div class="fa-media-split-visual">
            ${renderSplitFigure(data.slides.pediatric, esc, '兒童按壓示範')}
          </div>
        </div>
      </section>

      <!-- ⑪ 獨立小兒篇②：未滿 1 歲嬰兒 CPR（取消雙手指法）＋超大 cpr-infant-2thumb.png -->
      <section class="fa-block slide-section" data-slide-id="cpr-infant" data-slide-title="CPR｜小兒篇②：嬰兒 CPR（最新雙拇指環抱法）" aria-labelledby="cpr-heading-11">
        <div class="fa-block-header">
          <span class="fa-kicker">獨立小兒與嬰兒篇 ②・2025/2026 AHA 最新指引</span>
          <h3 id="cpr-heading-11" class="fa-block-title">未滿 1 歲嬰兒 CPR：雙拇指環抱／單手掌根</h3>
        </div>

        <div class="fa-callout fa-callout--danger">
          <strong>最新指引重大更新：已正式取消「雙手指（兩指）法」！</strong>
          <p class="pres-hide">嬰兒平躺壓胸請全面改採<strong>「雙拇指環抱胸廓法（首選）」</strong>，或於無法環抱時改用<strong>「單手掌根按壓法」</strong>。</p>
        </div>

        <div class="fa-media-split fa-mt-md">
          <div class="fa-media-split-text">
            <article class="fa-mini-card fa-mini-card--danger">
              <div class="fa-age-head">
                <h4>${esc(data.pediatricSection.infant.title)}</h4>
                <span class="fa-badge fa-badge--danger">${esc(data.pediatricSection.infant.badge)}</span>
              </div>
              <ul class="fa-check-list fa-mt-sm">
                ${renderDualList(data.pediatricSection.infant.points, esc)}
              </ul>
            </article>
          </div>
          <div class="fa-media-split-visual">
            ${renderSplitFigure(data.slides.infant2Thumb, esc, '最新嬰兒雙拇指法')}
          </div>
        </div>
      </section>

      <!-- ⑫ 獨立小兒篇③：兒童 AED 前後貼法＋成人／兒童／嬰兒核心速查表 -->
      <section class="fa-block slide-section" data-slide-id="cpr-pediatric-summary" data-slide-title="CPR｜小兒篇③：兒童 AED 前後貼法與全齡速查表" aria-labelledby="cpr-heading-12">
        <div class="fa-block-header">
          <span class="fa-kicker">獨立小兒與嬰兒篇 ③・全齡重點總覽</span>
          <h3 id="cpr-heading-12" class="fa-block-title">兒童 AED 前後貼法與全齡 CPR 速查表</h3>
        </div>

        <article class="fa-callout fa-callout--secondary">
          <strong>${esc(data.pediatricSection.aedRule.title)}</strong>
          ${renderDualText(data.pediatricSection.aedRule.desc, data.pediatricSection.aedRule.short, esc)}
        </article>

        <div class="fa-table-wrap fa-mt-md">
          <table class="fa-table">
            <caption class="fa-table-caption">
              <span>民眾版成人、兒童與嬰兒 CPR 核心差異速查表</span>
              <span class="fa-table-scroll-hint">📱 左右滑動查看完整對照</span>
            </caption>
            <thead>
              <tr>
                <th scope="col">比較項目</th>
                <th scope="col">成人</th>
                <th scope="col">兒童（1 歲至青春期）</th>
                <th scope="col">嬰兒（未滿 1 歲）</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">確認意識</th>
                <td>呼喚＋輕拍雙肩</td>
                <td>呼喚＋輕拍雙肩</td>
                <td>呼喚＋<strong>輕拍腳掌（足底）</strong></td>
              </tr>
              <tr>
                <th scope="row">按壓位置</th>
                <td>兩乳頭連線中點（胸骨）</td>
                <td><strong>兩乳頭連線中間</strong></td>
                <td><strong>兩乳頭連線中點正下方</strong></td>
              </tr>
              <tr>
                <th scope="row">按壓手法</th>
                <td>雙手交疊掌根垂直下壓</td>
                <td>單手或雙手掌根</td>
                <td><strong>雙拇指環抱（首選）</strong>或<strong>單手掌根</strong>（已取消雙手指法）</td>
              </tr>
              <tr>
                <th scope="row">深度與速率</th>
                <td>5–6 公分｜100–120 次／分</td>
                <td>胸廓 1/3（約 5 公分）｜100–120 次／分</td>
                <td>胸廓 1/3（約 4 公分）｜100–120 次／分</td>
              </tr>
              <tr>
                <th scope="row">AED 貼片</th>
                <td>右上鎖骨下 ＋ 左乳外側腋中線<span class="pres-hide">（左腋窩正下方側邊）</span></td>
                <td colspan="2">優先兒科貼片；僅成人貼片易重疊時改<strong>「前胸＋後背」前後貼法</strong></td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <dialog class="fa-lightbox" closedby="any" aria-label="教材圖示放大檢視">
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

  mountVideoIntoSlot(containerEl.querySelector('[data-video-slot="cpr"]'), video, context, esc);
  mountVideoIntoSlot(containerEl.querySelector('[data-video-slot="cpr-dacpr"]'), daCprVideo, context, esc);
  bindGalleryLightbox(containerEl, setupDialog, context);
}
