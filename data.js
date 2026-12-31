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
/* doshaEffect: -1 鎮静 / 0 中立 / +1 増加 */
const DRAVYA=[
 {id:"ghee",name:"ギー",category:"食材・料理",rasas:["甘"],virya:"平性",doshaEffect:{v:-1,p:-1,k:1},agniNote:"消化の火を荒立てずに油分を補うとされる",usage:"温かい食事に小さじ1ほど。量は体調に合わせて少量から。"},
 {id:"cumin",name:"クミン",category:"スパイス",rasas:["辛","苦"],virya:"温性",doshaEffect:{v:-1,p:0,k:-1},agniNote:"ガスの張りを和らげ、消化を後押しするとされる",usage:"白湯に炒った種を入れるクミンティーや、野菜炒めに。"},
 {id:"coriander",name:"コリアンダー",category:"スパイス",rasas:["苦","渋","甘"],virya:"冷性",doshaEffect:{v:0,p:-1,k:0},agniNote:"熱を冷ましつつ消化を助けるとされる",usage:"種を白湯で煮出すコリアンダーウォーターに。"},
 {id:"fennel",name:"フェンネル",category:"スパイス",rasas:["甘","辛"],virya:"冷性",doshaEffect:{v:-1,p:-1,k:0},agniNote:"食後の重さや口の不快感を整えるとされる",usage:"食後に種を数粒噛む、またはフェンネルティーに。"},
 {id:"ginger",name:"ジンジャー（生姜）",category:"スパイス",rasas:["辛","甘"],virya:"温性",doshaEffect:{v:-1,p:1,k:-1},agniNote:"消化の火を点火する代表格とされる",usage:"すりおろして汁物やお茶に。熱感が強い日は控えめに。"},
 {id:"turmeric",name:"ターメリック",category:"スパイス",rasas:["苦","辛","渋"],virya:"温性",doshaEffect:{v:0,p:0,k:-1},agniNote:"重さ・停滞感を軽くする方向に働くとされる",usage:"カレーや温めたミルク（ゴールデンミルク）に少量。"},
 {id:"cardamom",name:"カルダモン",category:"スパイス",rasas:["辛","甘"],virya:"温性",doshaEffect:{v:-1,p:0,k:-1},agniNote:"重い食事のあとの口と胃を軽くするとされる",usage:"チャイやコーヒーに1粒。香りで気分転換にも。"},
 {id:"blackpepper",name:"黒胡椒",category:"スパイス",rasas:["辛"],virya:"温性",doshaEffect:{v:0,p:1,k:-1},agniNote:"停滞した消化に刺激を与えるとされる",usage:"汁物や卵料理にひと振り。熱感が強い日は避ける。"},
 {id:"cinnamon",name:"シナモン",category:"スパイス",rasas:["甘","辛","渋"],virya:"温性",doshaEffect:{v:-1,p:1,k:-1},agniNote:"冷えと重さを温めて巡らせる方向とされる",usage:"温かい飲み物や焼き芋に。甘い香りで満足感も。"},
 {id:"triphala",name:"トリファラ",category:"ハーブ",rasas:["渋","酸","甘","苦","辛"],virya:"平性",doshaEffect:{v:-1,p:-1,k:-1},agniNote:"3ドーシャ全体を整える古典的な複合ハーブとされる",usage:"就寝前に白湯に溶かすのが古典的な使い方。"},
 {id:"sayu",name:"白湯",category:"飲み物",rasas:["甘"],virya:"温性",doshaEffect:{v:-1,p:0,k:-1},agniNote:"消化管を温め、朝の巡りを助けるとされる",usage:"起床後と食間に少しずつ。がぶ飲みはしない。"},
 {id:"shogayu",name:"生姜湯",category:"飲み物",rasas:["辛","甘"],virya:"温性",doshaEffect:{v:-1,p:1,k:-1},agniNote:"冷えた胃を温め、食欲のスイッチを入れるとされる",usage:"食事の15分前や冷えた夕方に。"},
 {id:"hojicha",name:"ほうじ茶",category:"飲み物",rasas:["渋","苦"],virya:"平性",doshaEffect:{v:0,p:-1,k:-1},agniNote:"香ばしさで食後を締め、カフェインは比較的穏やか",usage:"食後や午後の切り替えに。夜は薄めに。"},
 {id:"tochucha",name:"杜仲茶",category:"飲み物",rasas:["渋","甘"],virya:"平性",doshaEffect:{v:-1,p:0,k:0},agniNote:"ノンカフェインで夕方以降の水分補給向き",usage:"カフェインのカットオフ後の飲み物として。"},
 {id:"rooibos",name:"ルイボスティー",category:"飲み物",rasas:["甘","渋"],virya:"平性",doshaEffect:{v:-1,p:-1,k:0},agniNote:"ノンカフェインで熱感を荒立てにくいとされる",usage:"夜の水分補給や、ほてりが気になる日に。"},
 {id:"kuromamecha",name:"黒豆茶",category:"飲み物",rasas:["甘","渋"],virya:"平性",doshaEffect:{v:0,p:-1,k:-1},agniNote:"香ばしく、むくみ感のある日の水分補給向きとされる",usage:"食事と一緒に温かく。"},
 {id:"khichdi",name:"キチャリ（豆と米の粥）",category:"食材・料理",rasas:["甘","塩"],virya:"平性",doshaEffect:{v:-1,p:-1,k:-1},agniNote:"消化に軽く、回復食の中心とされる",usage:"ムング豆と米を柔らかく炊き、ギーとクミンで。"},
 {id:"mushiyasai",name:"蒸し野菜",category:"食材・料理",rasas:["甘","苦"],virya:"平性",doshaEffect:{v:-1,p:-1,k:-1},agniNote:"生野菜より消化負担が軽いとされる",usage:"温かいうちに塩と良質な油を少量。"},
 {id:"yakiimo",name:"焼き芋",category:"食材・料理",rasas:["甘"],virya:"温性",doshaEffect:{v:-1,p:0,k:1},agniNote:"甘みと温かさで空腹の波を落ち着けるとされる",usage:"間食に半分ほど。オリーブオイルと塩も合う。"},
 {id:"daikonoroshi",name:"大根おろし",category:"食材・料理",rasas:["辛","甘"],virya:"冷性",doshaEffect:{v:0,p:-1,k:-1},agniNote:"脂っこい食事の消化を助けるとされる",usage:"焼き魚や揚げ物のお供に。冷えが強い日は少量に。"},
 {id:"misoshiru",name:"味噌汁",category:"食材・料理",rasas:["塩","甘"],virya:"温性",doshaEffect:{v:-1,p:0,k:0},agniNote:"温かい塩味が食事の始まりの合図になるとされる",usage:"食事の最初に。具は季節の野菜と海藻で。"},
 {id:"almond",name:"アーモンド",category:"食材・料理",rasas:["甘","渋"],virya:"温性",doshaEffect:{v:-1,p:0,k:1},agniNote:"油分と重さで乾燥・空腹感を補うとされる",usage:"一晩浸水して皮をむくと古典的。1日5〜10粒目安。"},
 {id:"honey",name:"はちみつ",category:"食材・料理",rasas:["甘","渋"],virya:"温性",doshaEffect:{v:0,p:1,k:-1},agniNote:"重さを軽くする甘味とされる（加熱は避けるのが古典的）",usage:"ぬるめの飲み物に少量。熱いお茶には入れない。"},
 {id:"dates",name:"デーツ",category:"食材・料理",rasas:["甘"],virya:"温性",doshaEffect:{v:-1,p:-1,k:1},agniNote:"甘みと重さで消耗感を補うとされる",usage:"間食に2〜3粒。温めたミルクと合わせるのも古典的。"},
 {id:"sesameoil",name:"ごま油",category:"食材・料理",rasas:["甘","苦","渋"],virya:"温性",doshaEffect:{v:-1,p:1,k:0},agniNote:"乾燥を潤し、冷えを温める油とされる",usage:"料理の仕上げや、入浴前の軽いオイルケアに。"},
 {id:"ashwagandha",name:"アシュワガンダ",category:"ハーブ",rasas:["苦","渋","甘"],virya:"温性",doshaEffect:{v:-1,p:1,k:1},agniNote:"消耗と落ち着かなさを鎮める方向とされる",usage:"温めたミルクに溶かすのが古典的。体調に合わせて。"},
 {id:"brahmi",name:"ブラフミー（ゴツコラ）",category:"ハーブ",rasas:["苦","渋","甘"],virya:"冷性",doshaEffect:{v:-1,p:-1,k:0},agniNote:"熱と落ち着かなさを冷まして整えるとされる",usage:"お茶として。集中したい午後に。"},
 {id:"mct",name:"MCTオイル",category:"食材・料理",rasas:["甘"],virya:"平性",doshaEffect:{v:-1,p:0,k:0},agniNote:"消化負担の軽い油分として使われることがある",usage:"コーヒーや汁物に小さじ1から少量ずつ。"}
];
const PRAKRITI_QUESTIONS=[
 {q:"骨格・体つきは？",options:[{t:"細身で関節が目立つ",d:"V"},{t:"中肉で筋肉がつきやすい",d:"P"},{t:"がっしりして骨太",d:"K"}]},
 {q:"肌質は？",options:[{t:"乾燥しやすく薄い",d:"V"},{t:"敏感で赤み・ほてりが出やすい",d:"P"},{t:"厚みがあり潤いが保たれる",d:"K"}]},
 {q:"寒さ・暑さの耐性は？",options:[{t:"寒さと風が苦手",d:"V"},{t:"暑さと日差しが苦手",d:"P"},{t:"湿気と寒さで重だるくなる",d:"K"}]},
 {q:"食欲の安定性は？",options:[{t:"波があり、食べ忘れることもある",d:"V"},{t:"強く、空腹でイライラしやすい",d:"P"},{t:"安定していて食事を抜いても平気",d:"K"}]},
 {q:"睡眠の深さは？",options:[{t:"浅く、目覚めやすい",d:"V"},{t:"寝つきはよいが暑さで目覚める",d:"P"},{t:"深く長く、朝起きるのがつらい",d:"K"}]},
 {q:"思考のスピードは？",options:[{t:"速く、発想が次々浮かぶ",d:"V"},{t:"鋭く、論理的に詰める",d:"P"},{t:"じっくり、腰を据えて考える",d:"K"}]},
 {q:"ストレス反応は？",options:[{t:"不安・心配が先に立つ",d:"V"},{t:"イライラ・批判的になる",d:"P"},{t:"引きこもって動きたくなくなる",d:"K"}]},
 {q:"体重の変化は？",options:[{t:"増えにくく、減りやすい",d:"V"},{t:"増減が食事量に素直に連動する",d:"P"},{t:"増えやすく、減りにくい",d:"K"}]},
 {q:"話し方・声は？",options:[{t:"速く、話題が飛びやすい",d:"V"},{t:"はっきり、説得力がある",d:"P"},{t:"ゆっくり、穏やかで響く",d:"K"}]},
 {q:"1日のリズムは？",options:[{t:"日によって大きく変わる",d:"V"},{t:"計画通りに回したい",d:"P"},{t:"一定で、変化は苦手",d:"K"}]}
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
