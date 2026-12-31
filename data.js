"use strict";
/* AGNI / GUNA master data */
const TIME_BLOCKS=[
 {start:6,end:10,dosha:"K",name:"Kapha",label:"重・安定",note:"消化の火は弱め。白湯と軽い運動で体を起こす時間帯です。",advice:"白湯をゆっくり飲み、軽く歩く・伸ばすなど小さな動きから始めるのが目安です。"},
 {start:10,end:14,dosha:"P",name:"Pitta",label:"熱・消化",note:"アグニ（消化の火）が最大になりやすい時間帯。メイン食のベストタイムです。",advice:"1日でいちばんしっかりした食事をこの帯に置くと、消化の負担が分散しやすくなります。"},
 {start:14,end:18,dosha:"V",name:"Vata",label:"軽・風",note:"集中・創造に向く軽やかな時間帯。乾燥とカフェイン過多に注意。",advice:"水分をこまめに取り、カフェインは控えめに。短い休憩で呼吸を整えるのが目安です。"},
 {start:18,end:22,dosha:"K",name:"Kapha",label:"重・鎮静",note:"軽めの夕食・入浴・就寝準備の時間帯です。",advice:"夕食は軽めに、入浴で温まってから照明を落とす流れが目安です。"},
 {start:22,end:2,dosha:"P",name:"Pitta",label:"修復",note:"睡眠による回復帯。夜更かし・夜食に注意。",advice:"この帯は眠っているのが目安です。夜食は消化の火を修復からそらしてしまいます。"},
 {start:2,end:6,dosha:"V",name:"Vata",label:"覚醒",note:"目覚めが軽い時間帯。起床と排泄のリズムを整える帯です。",advice:"起きたら白湯と日光で体内時計を合わせるのが目安です。"}
];
const AGNI_STATES=[
 {id:"Sama",name:"Sama",label:"安定",note:"食欲と消化のリズムがそろっている状態"},
 {id:"Vishama",name:"Vishama",label:"不安定・風",note:"冷え、ガス、空腹の波がある状態"},
 {id:"Tikshna",name:"Tikshna",label:"過剰・火",note:"胃の熱、強い空腹感がある状態"},
 {id:"Manda",name:"Manda",label:"低下・水",note:"胃もたれ、食後の眠気がある状態"}
];
/**
 * AGNI / GUNA - DRAVYA (食材・スパイス・お茶・ハーブ辞典)
 * 25品目の初期データ
 *
 * doshaEffect: -1 = 鎮静（下げる / MATCH対象）, 0 = 中立, 1 = 増加（上げる）
 * rasas: 6味（甘・酸・塩・辛・苦・渋）
 * virya: 温性 / 冷性 / 平性
 */

const DRAVYA_DATA = [
  // ===== スパイス (8品目) =====
  {
    id: "cumin",
    name: "クミン（ジーラ）",
    category: "スパイス",
    rasas: ["辛", "苦"],
    virya: "温性",
    doshaEffect: { v: -1, p: 0, k: -1 },
    agniNote: "消化の火を穏やかに高め、食後のガスや張りを抑える万能スパイス。",
    usage: "白湯に小さじ1/2を煮出してクミンティーに。炒め物やスープの香り付けにも。"
  },
  {
    id: "coriander",
    name: "コリアンダーシード",
    category: "スパイス",
    rasas: ["甘", "苦", "渋"],
    virya: "冷性",
    doshaEffect: { v: -1, p: -1, k: -1 },
    agniNote: "熱を持たせずに消化を助ける。ピッタ過剰や胃の熱感がある時に最適。",
    usage: "軽く潰してお湯を注ぎ、蒸らしてハーブティーに。夏の水分補給にも好相性。"
  },
  {
    id: "fennel",
    name: "フェンネルシード",
    category: "スパイス",
    rasas: ["甘", "辛", "苦"],
    virya: "冷性",
    doshaEffect: { v: -1, p: -1, k: -1 },
    agniNote: "食後の消化を促進しつつ、胃の熱や膨満感をスッと鎮める。",
    usage: "食後に数粒そのまま噛むか、お湯で抽出して飲む。"
  },
  {
    id: "ginger",
    name: "ジンジャー（生姜）",
    category: "スパイス",
    rasas: ["辛", "甘"],
    virya: "温性",
    doshaEffect: { v: -1, p: 1, k: -1 },
    agniNote: "低下したアグニに点火する代表格。生は穏やか、乾燥はより強い温め作用。",
    usage: "食前に薄切り1枚に塩を少々振って噛む。すりおろしを味噌汁や白湯に。"
  },
  {
    id: "turmeric",
    name: "ターメリック（ウコン）",
    category: "スパイス",
    rasas: ["苦", "渋", "辛"],
    virya: "温性",
    doshaEffect: { v: 0, p: 0, k: -1 },
    agniNote: "巡りと浄化を助け、重だるさや停滞感を払う。黒胡椒と合わせると吸収効率が上がる。",
    usage: "キチャリや蒸し野菜、温かいミルク・豆乳にひとつまみ加える。"
  },
  {
    id: "cardamom",
    name: "カルダモン",
    category: "スパイス",
    rasas: ["甘", "辛"],
    virya: "冷性",
    doshaEffect: { v: -1, p: -1, k: -1 },
    agniNote: "コーヒーや乳製品の重さ・刺激を和らげ、食後の頭のスッキリ感を保つ。",
    usage: "鞘を割って中の種をコーヒーや紅茶、白湯に1〜2粒浮かべる。"
  },
  {
    id: "black_pepper",
    name: "黒胡椒",
    category: "スパイス",
    rasas: ["辛"],
    virya: "温性",
    doshaEffect: { v: -1, p: 1, k: -1 },
    agniNote: "停滞した消化（Manda）を鋭く刺激し、未消化物の蓄積を防ぐ。",
    usage: "挽きたてをスープや蒸し野菜に。胃に熱がある時は控えめにする。"
  },
  {
    id: "cinnamon",
    name: "シナモン",
    category: "スパイス",
    rasas: ["辛", "甘", "渋"],
    virya: "温性",
    doshaEffect: { v: -1, p: 1, k: -1 },
    agniNote: "末端の冷えを温め、甘味による重さを軽くして消化を後押しする。",
    usage: "焼き芋、オートミール、温かいお茶にひと振り。セイロン種が穏やかで日常向き。"
  },

  // ===== ハーブ (1品目) =====
  {
    id: "triphala",
    name: "トリファラ",
    category: "ハーブ",
    rasas: ["甘", "酸", "辛", "苦", "渋"],
    virya: "平性",
    doshaEffect: { v: -1, p: -1, k: -1 },
    agniNote: "塩味以外の5味を備え、3ドーシャを整えながら穏やかな排泄と消化の土台を支える。",
    usage: "就寝前または起床時に、ぬるま湯と一緒に少量（目安に従い）取り入れる。"
  },

  // ===== 飲み物 (6品目) =====
  {
    id: "sayu",
    name: "白湯（さゆ）",
    category: "飲み物",
    rasas: ["甘"],
    virya: "温性",
    doshaEffect: { v: -1, p: 0, k: -1 },
    agniNote: "胃腸に一切の負担をかけず、冷えた消化管を内側から温めてアグニを起こす。",
    usage: "起床後や食間に、すすれる温度（50〜60℃目安）でゆっくり飲む。"
  },
  {
    id: "ginger_tea",
    name: "生姜湯",
    category: "飲み物",
    rasas: ["辛", "甘"],
    virya: "温性",
    doshaEffect: { v: -1, p: 1, k: -1 },
    agniNote: "冷えや朝の重だるさが強い時に、素早く血流と消化の火を立ち上げる。",
    usage: "寒い朝や冷えを感じた夕方に。ピッタ優勢時は生姜を控えめにする。"
  },
  {
    id: "hojicha",
    name: "ほうじ茶",
    category: "飲み物",
    rasas: ["渋", "苦"],
    virya: "温性",
    doshaEffect: { v: 0, p: -1, k: -1 },
    agniNote: "カフェインが少なく胃に優しい。焙煎の香ばしさが食後の重さを軽くする。",
    usage: "食後や夕方以降のリラックスタイムに温かい状態で飲む。"
  },
  {
    id: "tochucha",
    name: "杜仲茶",
    category: "飲み物",
    rasas: ["苦", "渋"],
    virya: "平性",
    doshaEffect: { v: 0, p: -1, k: -1 },
    agniNote: "ノンカフェインで巡りを妨げず、むくみや重だるさ（Kapha）が気になる日に合う。",
    usage: "日中の水分補給や夜の食事のお供に。冷やさず常温〜温かめで。"
  },
  {
    id: "rooibos",
    name: "ルイボスティー",
    category: "飲み物",
    rasas: ["甘", "渋"],
    virya: "平性",
    doshaEffect: { v: -1, p: -1, k: 0 },
    agniNote: "カフェインゼロで刺激が少なく、乾燥やほてりがある時の水分補給に適する。",
    usage: "午後以降のカフェイン回避タイムや入浴後の水分補給に。"
  },
  {
    id: "kuromamecha",
    name: "黒豆茶",
    category: "飲み物",
    rasas: ["甘", "渋"],
    virya: "温性",
    doshaEffect: { v: -1, p: 0, k: 0 },
    agniNote: "穏やかな甘味と温性で、ヴァータの冷え・乾燥を優しく潤す。",
    usage: "秋冬の乾燥期や、夕方以降の落ち着いた一服に。"
  },

  // ===== 食材・料理 (10品目) =====
  {
    id: "ghee",
    name: "ギー（精製バター）",
    category: "食材・料理",
    rasas: ["甘"],
    virya: "冷性",
    doshaEffect: { v: -1, p: -1, k: 1 },
    agniNote: "熱を上げずにアグニを高める最上の良質油。乾燥（Vata）と炎症・熱（Pitta）を鎮める。",
    usage: "温かいご飯やキチャリ、味噌汁に小さじ1/2〜1を垂らす。カパ過多時は控えめに。"
  },
  {
    id: "kitchari",
    name: "キチャリ（豆と米の粥）",
    category: "食材・料理",
    rasas: ["甘", "渋"],
    virya: "平性",
    doshaEffect: { v: -1, p: -1, k: -1 },
    agniNote: "消化負担が極めて低く、断食明けや胃腸リカバリー時の基本食となる完全バランス食。",
    usage: "米とムング豆をクミン・ターメリック・生姜・少量のギーで柔らかく煮込む。"
  },
  {
    id: "steamed_veg",
    name: "蒸し野菜",
    category: "食材・料理",
    rasas: ["甘", "渋"],
    virya: "温性",
    doshaEffect: { v: -1, p: -1, k: -1 },
    agniNote: "生野菜より消化しやすく、水分と温かさを保ったまま胃腸に届く。",
    usage: "季節の根菜やきのこを蒸し、塩と少量のオリーブオイルまたはギーで仕上げる。"
  },
  {
    id: "baked_sweet_potato",
    name: "焼き芋",
    category: "食材・料理",
    rasas: ["甘"],
    virya: "平性",
    doshaEffect: { v: -1, p: -1, k: 1 },
    agniNote: "自然な甘味と重みでヴァータの落ち着かなさを鎮め、持続的なエネルギーになる。",
    usage: "温かいまま少量の良質な油と塩を添えて食べる。冷めすぎたものは温め直す。"
  },
  {
    id: "grated_daikon",
    name: "大根おろし",
    category: "食材・料理",
    rasas: ["辛", "甘"],
    virya: "温性",
    doshaEffect: { v: 0, p: 0, k: -1 },
    agniNote: "消化酵素が豊富で、脂質や炭水化物の食後の重さ（Manda）を軽くする。",
    usage: "焼き魚や主菜に添える。冷えが強い時は温かい汁物に加えてみぞれ汁にする。"
  },
  {
    id: "miso_soup",
    name: "味噌汁",
    category: "食材・料理",
    rasas: ["塩", "甘"],
    virya: "温性",
    doshaEffect: { v: -1, p: 0, k: -1 },
    agniNote: "発酵の力と温かさで消化管を潤し、塩味がアグニを穏やかに刺激する。",
    usage: "食事の最初に温かい状態で飲む。乾燥時はわかめや根菜、冷え時は生姜をプラス。"
  },
  {
    id: "almond",
    name: "アーモンド（浸水・皮むき）",
    category: "食材・料理",
    rasas: ["甘"],
    virya: "温性",
    doshaEffect: { v: -1, p: 0, k: 1 },
    agniNote: "良質な油分と滋養でヴァータを安定させる。浸水して薄皮をむくと消化負担が減る。",
    usage: "一晩水に浸して皮をむき、1日5〜10粒ほどを間食や朝食に。"
  },
  {
    id: "honey",
    name: "はちみつ（非加熱）",
    category: "食材・料理",
    rasas: ["甘", "渋"],
    virya: "温性",
    doshaEffect: { v: 0, p: 0, k: -1 },
    agniNote: "甘味でありながらカパの停滞を削る特殊な性質を持つ。※アーユルヴェーダでは加熱厳禁。",
    usage: "白湯やハーブティーが人肌（40℃以下）に冷めてから小さじ1を加える。"
  },
  {
    id: "dates",
    name: "デーツ",
    category: "食材・料理",
    rasas: ["甘"],
    virya: "冷性",
    doshaEffect: { v: -1, p: -1, k: 1 },
    agniNote: "素早く滋養を補い、運動後の疲労やヴァータ・ピッタの消耗を穏やかに回復させる。",
    usage: "午後の間食やラン後の補食に1〜2粒。ギーを少し挟むとヴァータ鎮静度が増す。"
  },
  {
    id: "sesame_oil",
    name: "ごま油（太白・焙煎）",
    category: "食材・料理",
    rasas: ["甘", "渋"],
    virya: "温性",
    doshaEffect: { v: -1, p: 1, k: 0 },
    agniNote: "強い温めと潤い作用で、冷えと乾燥（Vata）を最も効率よく中和する。",
    usage: "冬場の調理油として少量使うほか、太白ごま油は乾燥時のセルフオイルケアにも。"
  }
];

// グローバル参照用（index.htmlでapp.jsより先に読み込む想定）
window.DRAVYA_DATA = DRAVYA_DATA;
const PRAKRITI_QUESTIONS=[
 {q:"体格・骨格",options:[{t:"A 細身で関節が目立ち体重が増えにくい",d:"V"},{t:"B 中肉中背で筋肉がつきやすく安定",d:"P"},{t:"C がっしり・丸みがあり増えやすい",d:"K"}]},
 {q:"肌と髪の傾向",options:[{t:"A 乾燥しやすく冬に粉をふきやすい",d:"V"},{t:"B 温かく赤みや吹き出物が出やすい",d:"P"},{t:"C しっとりして皮脂やむくみが出やすい",d:"K"}]},
 {q:"寒暖の苦手さ",options:[{t:"A 寒さ・乾燥・冷風が苦手で手足が冷えやすい",d:"V"},{t:"B 暑さと強い日差しが苦手で汗をかきやすい",d:"P"},{t:"C 湿気と冷え（梅雨や雨）が苦手で体が重くなる",d:"K"}]},
 {q:"食欲と消化の波",options:[{t:"A 空腹に波がありガスが溜まりやすい",d:"V"},{t:"B 食欲が強く遅れるとイライラ・胃の熱感",d:"P"},{t:"C 食欲は穏やかだが食後に眠くなりやすい",d:"K"}]},
 {q:"睡眠の質",options:[{t:"A 眠りが浅く途中で目覚めやすい",d:"V"},{t:"B 寝つきは普通だが深夜に冴えると頭が回る",d:"P"},{t:"C 深く長く眠れ、朝の立ち上がりが遅い",d:"K"}]},
 {q:"日常のペース",options:[{t:"A 行動や判断が速いが飽きやすく疲れやすい",d:"V"},{t:"B 目的志向でテキパキ動き非効率に焦りやすい",d:"P"},{t:"C ゆったり一定ペースで粘り強い",d:"K"}]},
 {q:"思考と記憶",options:[{t:"A 発想が次々浮かび覚えるのも忘れるのも速い",d:"V"},{t:"B 論理的に整理し数字や手順の記憶が強い",d:"P"},{t:"C 理解はゆっくりだが一度覚えると忘れにくい",d:"K"}]},
 {q:"ストレス時の反応",options:[{t:"A 不安・ソワソワ感・呼吸が浅くなる",d:"V"},{t:"B イライラ・批判的になり肩や頭に熱がこもる",d:"P"},{t:"C 無気力・甘いものや寝だめに走る",d:"K"}]},
 {q:"便通の傾向",options:[{t:"A 乾燥気味・コロコロ・不規則になりやすい",d:"V"},{t:"B 1日1〜2回で柔らかめ〜やや緩くなりやすい",d:"P"},{t:"C 重くまとまりがありリズムはゆっくり一定",d:"K"}]},
 {q:"好みの気候・環境",options:[{t:"A 暖かく湿り気のある静かな空間",d:"V"},{t:"B 涼しく風通しの良い整頓された空間",d:"P"},{t:"C 乾燥して暖かく少し変化のある空間",d:"K"}]}
];
const PROTOCOLS=[
 {id:"dinacharya",name:"通常ディナチャリヤ（基本日課）",summary:"起床〜就寝までの標準リズム",steps:[
  ["06:00前後","起床・白湯","Vata帯の軽さで起き、白湯で巡りを始める"],
  ["朝","軽い運動・日光","Kapha帯の重さを動きで散らす"],
  ["10:00–14:00","メイン食","Pitta帯にいちばんしっかりした食事を置く"],
  ["午後","集中・創造","Vata帯は水分を取りながら軽やかに働く"],
  ["18:00–22:00","軽い夕食・入浴","Kapha帯に鎮静へ切り替える"],
  ["22:00前後","就寝","Pitta修復帯の初めに眠りに入る"]]},
 {id:"drycare",name:"乾燥・寒暖差ケア",summary:"冷えや皮膚バリア低下が気になる日の保湿・温かい油分・刺激物制限",steps:[
  ["朝","温かい飲み物","白湯・生姜湯で内側から温める"],
  ["日中","油分の補給","ギー・ごま油など温かい油分を少量ずつ"],
  ["外出時","首・手首・足首を守る","風（Vata）の入口を覆う"],
  ["入浴前","軽いオイルケア","ごま油を薄く塗ってから温まる"],
  ["夜","刺激物を控える","辛味・カフェイン・冷たい飲食を減らす"]]},
 {id:"gutrecovery",name:"胃腸リカバリー",summary:"断食明けや食生活の乱れ後に消化の火を段階的に戻す回復食ステップ",steps:[
  ["第1段階","白湯・重湯","まず温かい水分とごく軽い粥から"],
  ["第2段階","キチャリ","豆と米の粥で消化の火を慣らす"],
  ["第3段階","蒸し野菜・味噌汁","温かい汁物と柔らかい野菜を足す"],
  ["第4段階","通常食へ","たんぱく質と油分を少しずつ戻す"],
  ["共通","よく噛む・腹八分","量より消化のリズムを優先する"]]},
 {id:"activecare",name:"アクティブ・運動ケア",summary:"ランニングや発汗を伴う活動前後の水分・消化・休息の調整",steps:[
  ["運動前","軽い燃料","デーツや焼き芋など消化に軽い甘みを少量"],
  ["運動中","水分・塩分","こまめに少量ずつ補給する"],
  ["運動直後","温かい飲み物","冷たい飲み物のがぶ飲みは避ける"],
  ["食事","たんぱく質＋温かい主食","Pitta帯に寄せると消化しやすい"],
  ["夜","入浴と早めの就寝","発汗で増えた風を鎮静で中和する"]]}
];
const SEASONS=[
 {id:"spring",name:"春",dosha:"K",note:"冬に溜まった重さが緩み、鼻や頭の重さが出やすい季節とされます。"},
 {id:"rainy",name:"梅雨",dosha:"V",note:"湿気と気圧変化で消化の火が不安定になりやすい季節とされます。"},
 {id:"summer",name:"夏",dosha:"P",note:"熱が溜まり、ほてり・イライラ・胃の熱感が出やすい季節とされます。"},
 {id:"autumn",name:"秋",dosha:"V",note:"乾燥と風で、肌や喉の乾き・落ち着かなさが出やすい季節とされます。"},
 {id:"winter",name:"冬",dosha:"K",note:"寒さと重さで、停滞感・食後の眠気が出やすい季節とされます。"}
];

const SCENE_PRESETS=[
 {id:"cold-dry",name:"冷え・乾燥",sliders:{temp:-3,moist:-3,weight:-2},agni:"Vishama"},
 {id:"heavy",name:"胃もたれ・停滞",sliders:{temp:-1,moist:2,weight:3},agni:"Manda"},
 {id:"heat",name:"熱感・イライラ",sliders:{temp:3,moist:1,weight:-1},agni:"Tikshna"},
 {id:"exercise",name:"運動・発汗後",sliders:{temp:2,moist:-3,weight:-2},agni:"Vishama"},
 {id:"fasting",name:"断食明け回復",sliders:{temp:-2,moist:-2,weight:-3},agni:"Manda"}
];
const MORNING_CHECK=[
 {id:"tongue",label:"舌苔",options:[
  {t:"なし",sliders:{temp:0,moist:0,weight:0},agni:null},
  {t:"白く厚い",sliders:{temp:0,moist:2,weight:2},agni:"Manda"},
  {t:"黄色っぽい",sliders:{temp:2,moist:1,weight:0},agni:"Tikshna"}]},
 {id:"stool",label:"便通",options:[
  {t:"乾燥・硬め",sliders:{temp:0,moist:-3,weight:-1},agni:"Vishama"},
  {t:"良好",sliders:{temp:0,moist:0,weight:0},agni:null},
  {t:"軟らかめ・緩い",sliders:{temp:1,moist:2,weight:0},agni:"Tikshna"}]},
 {id:"wake",label:"起床時の体感",options:[
  {t:"軽い・浅い",sliders:{temp:-1,moist:0,weight:-2},agni:"Vishama"},
  {t:"安定",sliders:{temp:0,moist:0,weight:0},agni:null},
  {t:"重い・だるい",sliders:{temp:0,moist:1,weight:3},agni:"Manda"}]}
];
