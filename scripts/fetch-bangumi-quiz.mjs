import { mkdir, writeFile } from "node:fs/promises";
import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";

const ROOT = process.cwd();
const OUT_FILE = path.join(ROOT, "src", "data", "generatedQuizSets.ts");
const BANGUMI_SEARCH = "https://api.bgm.tv/search/subject";
const USER_AGENT = "anime-master-quiz-local-demo/0.1";
const execFileAsync = promisify(execFile);
const BANNED = [/我的英雄学院/i, /my hero academia/i, /boku no hero/i, /hero-academia/i];
const TARGET_PER_TYPE = 120;
const characterClues = {
  "one-piece": "路飞和草帽一伙",
  naruto: "漩涡鸣人、佐助和忍者小队",
  "demon-slayer": "炭治郎与鬼杀队",
  fullmetal: "爱德华与阿尔冯斯兄弟",
  railgun: "御坂美琴和学园都市能力者",
  "spy-family": "伪装家庭里的间谍、杀手和读心孩子",
  madoka: "鹿目圆和魔法少女们",
  "k-on": "放学后茶会的轻音部成员",
  hibike: "北宇治吹奏部成员",
  bocchi: "结束乐队成员",
  natsume: "夏目和猫咪老师",
  mononoke: "药郎和怪异事件",
  evangelion: "驾驶员与巨大机体",
  "code-geass": "鲁路修和反叛阵营",
  "yuru-camp": "喜欢露营的女高中生们",
  "girls-band-cry": "少女乐队成员",
};

const specialtyFillGroups = [
  {
    id: "body-sex-change",
    prompt: "请说出 5 位来自不同作品的、在肉体意义上既当过男人又当过女人的动画角色。",
    requiredCount: 5,
    answers: [
      ["早乙女乱马", ["乱马", "乱马1/2"]],
      ["天上欧蒂娜", ["欧蒂娜", "少女革命"]],
      ["藤咲凪彦", ["藤咲抚子", "守护甜心"]],
      ["一之濑弓子克里斯汀娜", ["克里斯", "Steins;Gate"]],
      ["恩维", ["Envy", "钢之炼金术师"]],
      ["夏美", ["女生爱女生"]],
      ["鸟羽美波", ["我要成为双马尾"]],
    ],
  },
  {
    id: "long-haired-men",
    prompt: "请说出 5 位长发的男性动画角色。",
    requiredCount: 5,
    answers: [
      ["桂小太郎", ["银魂"]],
      ["杀生丸", ["犬夜叉"]],
      ["藏马", ["幽游白书"]],
      ["白", ["火影忍者"]],
      ["绯村剑心", ["浪客剑心"]],
      ["迪卢木多", ["Fate/Zero"]],
      ["鲁路修", ["反叛的鲁路修"]],
      ["夏油杰", ["咒术回战"]],
      ["蓝染惣右介", ["死神"]],
    ],
  },
  {
    id: "special-eyes",
    prompt: "请说出 5 位来自不同作品的、眼睛有特殊能力的动画角色。",
    requiredCount: 5,
    answers: [
      ["宇智波佐助", ["佐助", "写轮眼"]],
      ["鲁路修", ["Geass", "反叛的鲁路修"]],
      ["两仪式", ["直死之魔眼", "空之境界"]],
      ["五条悟", ["六眼", "咒术回战"]],
      ["日向宁次", ["白眼", "火影忍者"]],
      ["库洛洛", ["猎人"]],
      ["金木研", ["东京喰种"]],
      ["爱尔奎特", ["真月谭月姬"]],
    ],
  },
  {
    id: "season-title",
    prompt: "请说出 5 个标题中带有春、夏、秋或冬的动画名称，每部算一个。",
    requiredCount: 5,
    answers: [
      ["夏目友人帐", ["夏目"]],
      ["春宵苦短，少女前进吧！", ["春宵苦短少女前进吧"]],
      ["冬季花园", ["Winter Garden"]],
      ["秋之回忆", ["Memories Off"]],
      ["夏日重现", ["Summer Time Rendering"]],
      ["凉宫春日的忧郁", ["凉宫春日"]],
      ["春原庄的管理人", ["春原庄"]],
      ["夏色奇迹", ["夏色キセキ"]],
      ["冬之蝉", ["冬の蝉"]],
    ],
  },
  {
    id: "live-action-before-anime",
    prompt: "请说出 5 个改编真人影视作品比改编动画出得更早的漫画。",
    requiredCount: 5,
    answers: [
      ["花样男子", ["流星花园"]],
      ["交响情人梦", ["Nodame Cantabile"]],
      ["极道鲜师", ["Gokusen"]],
      ["医龙", ["Team Medical Dragon"]],
      ["诈欺猎人", ["黑鹭"]],
      ["孤独的美食家", ["Kodoku no Gourmet"]],
      ["深夜食堂", ["Shinya Shokudo"]],
    ],
  },
  {
    id: "masochist-characters",
    prompt: "请说出 5 个属性包含抖 M 的动画角色。",
    requiredCount: 5,
    answers: [
      ["达克妮斯", ["Darkness", "为美好的世界献上祝福"]],
      ["猿飞菖蒲", ["小猿", "银魂"]],
      ["白井黑子", ["某科学的超电磁炮"]],
      ["姬路瑞希", ["笨蛋测验召唤兽"]],
      ["神崎兰子", ["偶像大师灰姑娘女孩"]],
      ["山田葵", ["迷糊餐厅"]],
      ["佐仓千代", ["月刊少女野崎君"]],
    ],
  },
];

const subjects = [
  ["one-piece", "海贼王", "海贼王", ["One Piece", "航海王"], "sea", "热血长篇", "海上冒险、伙伴、长期旅程"],
  ["nagi-asu", "来自风平浪静的明天", "来自风平浪静的明天", ["凪之明日", "Nagi no Asukara"], "sea", "青春群像", "海边、青春、情感变化"],
  ["amanchu", "蓝海少女", "蓝海少女", ["Amanchu"], "sea", "治愈日常", "潜水、海边、轻松日常"],
  ["grand-blue", "碧蓝之海", "碧蓝之海", ["Grand Blue"], "sea", "喜剧日常", "大学、潜水社、夸张喜剧"],
  ["children-sea", "海兽之子", "海兽之子", ["Children of the Sea"], "sea", "剧场动画", "海洋、奇观、电影感"],
  ["kuragehime", "海月姬", "海月姬", ["Kuragehime"], "sea", "女性群像", "宅文化、时尚、都市公寓"],
  ["umineko", "海猫鸣泣之时", "海猫鸣泣之时", ["Umineko"], "sea", "悬疑奇幻", "孤岛、推理、魔女传说"],
  ["made-abyss", "来自深渊", "来自深渊", ["Made in Abyss"], "underground", "黑暗奇幻", "深层探索、可爱外表下的残酷"],
  ["girls-last-tour", "少女终末旅行", "少女终末旅行", ["Girls' Last Tour"], "underground", "末世旅行", "废墟、旅行、安静对话"],
  ["land-lustrous", "宝石之国", "宝石之国", ["Land of the Lustrous"], "underground", "异质奇幻", "宝石生命、身体变化、月人"],
  ["haibane", "灰羽联盟", "灰羽联盟", ["Haibane Renmei"], "quiet", "安静寓言", "灰色小镇、翅膀、赎罪感"],
  ["aria", "水星领航员", "水星领航员", ["ARIA"], "quiet", "治愈日常", "水上都市、领航员、慢节奏"],
  ["mushishi", "虫师", "虫师", ["Mushishi"], "quiet", "自然怪谈", "虫、旅人、民俗故事"],
  ["kino", "奇诺之旅", "奇诺之旅", ["Kino's Journey"], "quiet", "公路寓言", "旅行、不同国家、短篇寓言"],
  ["k-on", "轻音少女", "轻音少女", ["K-ON", "K-On!", "轻音"], "music", "校园音乐", "社团、茶点、乐队日常"],
  ["naruto", "火影忍者", "火影忍者", ["Naruto", "火影"], "battle", "热血战斗", "忍者、羁绊、成长"],
  ["demon-slayer", "鬼灭之刃", "鬼灭之刃", ["Kimetsu no Yaiba", "鬼灭"], "battle", "和风战斗", "鬼、呼吸法、家族羁绊"],
  ["fullmetal", "钢之炼金术师", "钢之炼金术师", ["Fullmetal Alchemist", "钢炼"], "battle", "奇幻冒险", "炼金术、兄弟、等价交换"],
  ["railgun", "某科学的超电磁炮", "某科学的超电磁炮", ["Railgun", "超炮"], "battle", "都市异能", "学园都市、能力者、科学侧"],
  ["spy-family", "间谍过家家", "间谍过家家", ["SPY×FAMILY", "Spy x Family"], "comedy", "家庭喜剧", "伪装家庭、间谍、读心孩子"],
  ["madoka", "魔法少女小圆", "魔法少女小圆", ["Madoka Magica", "小圆", "魔圆"], "battle", "魔法少女", "愿望、代价、世界改写"],
  ["lain", "玲音", "玲音", ["Serial Experiments Lain", "lain"], "weird", "实验动画", "网络、身份、现实边界"],
  ["texhnolyze", "机魂末世录", "机魂末世录", ["TEXHNOLYZE"], "weird", "阴郁科幻", "地下城市、义体、毁灭感"],
  ["odd-taxi", "奇巧计程车", "奇巧计程车", ["ODDTAXI", "Odd Taxi"], "mystery", "群像悬疑", "出租车、动物外观、都市谜团"],
  ["ping-pong", "乒乓", "乒乓", ["Ping Pong The Animation"], "sports", "运动成长", "乒乓、才能、友情"],
  ["evangelion", "新世纪福音战士", "新世纪福音战士", ["EVA", "Evangelion"], "mecha", "机甲心理", "机体、使徒、心理崩塌"],
  ["gundam-0079", "机动战士高达", "机动战士高达", ["高达", "Gundam"], "mecha", "战争机甲", "宇宙战争、机体、政治阵营"],
  ["code-geass", "反叛的鲁路修", "反叛的鲁路修", ["Code Geass", "鲁路修"], "mecha", "战略反叛", "王权、棋局、机甲"],
  ["gurren-lagann", "天元突破红莲螺岩", "天元突破红莲螺岩", ["天元突破", "Gurren Lagann"], "mecha", "热血机甲", "钻头、突破、燃系升级"],
  ["patlabor", "机动警察", "机动警察", ["Patlabor"], "mecha", "职业机甲", "警察、机体、近未来职场"],
  ["macross", "超时空要塞", "超时空要塞", ["Macross"], "mecha", "机甲音乐", "可变战机、歌、宇宙战争"],
  ["yuru-camp", "摇曳露营", "摇曳露营", ["Yuru Camp", "露营"], "slice", "露营日常", "露营、料理、风景"],
  ["non-non-biyori", "悠哉日常大王", "悠哉日常大王", ["Non Non Biyori", "喵帕斯"], "slice", "乡村日常", "乡下、儿童、缓慢生活"],
  ["barakamon", "元气囝仔", "元气囝仔", ["Barakamon"], "slice", "岛屿成长", "书法、岛民、成长"],
  ["natsume", "夏目友人帐", "夏目友人帐", ["Natsume's Book of Friends", "夏目"], "spirit", "妖怪治愈", "妖怪、名字、温柔告别"],
  ["mononoke", "物怪", "物怪", ["モノノ怪", "Mononoke"], "spirit", "怪异推理", "药郎、形真理、妖怪事件"],
  ["spirited-away", "千与千寻", "千与千寻", ["Spirited Away"], "spirit", "神隐冒险", "汤屋、神明、名字"],
  ["xxxholic", "xxxHOLiC", "xxxHOLiC", ["四月一日灵异事件簿", "四月一日"], "spirit", "灵异委托", "愿望、代价、灵异店铺"],
  ["girls-band-cry", "Girls Band Cry", "Girls Band Cry", ["GBC"], "music", "乐队成长", "乐队、争执、舞台"],
  ["bocchi", "孤独摇滚", "孤独摇滚", ["Bocchi the Rock", "孤独摇滚！", "波奇"], "music", "乐队喜剧", "社恐、乐队、舞台"],
  ["beck", "BECK", "BECK", ["摇滚新乐团"], "music", "摇滚成长", "乐团、青春、现场"],
  ["kids-slope", "坂道上的阿波罗", "坂道上的阿波罗", ["Kids on the Slope"], "music", "爵士青春", "爵士、友情、昭和青春"],
  ["perfect-blue", "未麻的部屋", "未麻的部屋", ["Perfect Blue"], "mystery", "心理惊悚", "偶像、身份错乱、跟踪"],
  ["paprika", "红辣椒", "红辣椒", ["Paprika"], "weird", "梦境科幻", "梦境、现实侵蚀、游行"],
  ["kaiba", "海马", "海马", ["Kaiba"], "weird", "记忆科幻", "记忆、身体、身份"],
  ["sonny-boy", "Sonny Boy", "Sonny Boy", ["漂流少年"], "weird", "青春漂流", "学生、异空间、规则"],
  ["hibike", "吹响吧！上低音号", "吹响吧！上低音号", ["吹响吧上低音号", "吹响吧!上低音号!", "京吹", "上低音号", "Hibike! Euphonium"], "music", "吹奏部青春", "吹奏部、竞赛、社团关系"],
  ["shirobako", "白箱", "白箱", ["SHIROBAKO"], "work", "职场群像", "动画制作、职场、项目推进"],
  ["rakugo", "昭和元禄落语心中", "昭和元禄落语心中", ["落语心中"], "work", "传统艺能", "落语、师徒、时代变迁"],
  ["march-lion", "三月的狮子", "三月的狮子", ["3月的狮子", "March Comes in Like a Lion"], "quiet", "棋士成长", "将棋、家庭、孤独"],
  ["tatami", "四叠半神话大系", "四叠半神话大系", ["四叠半", "Tatami Galaxy"], "weird", "大学轮回", "大学社团、选择、重复时间"],
  ["eizouken", "别对映像研出手！", "别对映像研出手！", ["映像研", "Keep Your Hands Off Eizouken"], "work", "创作冒险", "动画制作、想象力、社团"],
  ["akiba-maid", "秋叶原冥途战争", "秋叶原冥途战争", ["秋叶原女仆战争"], "comedy", "黑色喜剧", "女仆、黑帮、荒诞冲突"],
  ["dorohedoro", "异兽魔都", "异兽魔都", ["Dorohedoro"], "weird", "黑暗奇幻", "魔法师、蜥蜴头、混沌都市"],
].map(([key, keyword, answer, aliases, bucket, theme, clue]) => ({ key, keyword, answer, aliases, bucket, theme, clue }));

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isBanned(value) {
  return BANNED.some((pattern) => pattern.test(JSON.stringify(value)));
}

function coverOf(subject) {
  return subject?.images?.large || subject?.images?.common || subject?.images?.medium || "";
}

function displayName(subject, fallback) {
  return subject?.name_cn || subject?.name || fallback;
}

async function getText(url) {
  const command = `$ProgressPreference='SilentlyContinue'; (Invoke-WebRequest -Uri ${JSON.stringify(url)} -Headers @{'User-Agent'=${JSON.stringify(USER_AGENT)}} -UseBasicParsing -TimeoutSec 20).Content`;
  const { stdout } = await execFileAsync(
    "powershell.exe",
    ["-NoProfile", "-EncodedCommand", Buffer.from(command, "utf16le").toString("base64")],
    { timeout: 30000, maxBuffer: 1024 * 1024 * 6 },
  );
  return stdout;
}

async function searchSubject(item) {
  const url = `${BANGUMI_SEARCH}/${encodeURIComponent(item.keyword)}?type=2&responseGroup=small&max_results=10`;
  const payload = JSON.parse(await getText(url));
  const candidates = (payload.list ?? []).filter((subject) => !isBanned(subject));
  const best =
    candidates.find((subject) => [subject.name_cn, subject.name].includes(item.keyword)) ||
    candidates.find((subject) => [subject.name_cn, subject.name, ...(item.aliases ?? [])].includes(item.answer)) ||
    candidates[0];
  const detail = best?.id ? await fetchSubjectDetail(best.id).catch(() => null) : null;
  return {
    ...item,
    bgmId: best?.id ?? null,
    title: displayName(best, item.answer),
    cover: coverOf(best),
    sceneImage: coverOf(best),
    characters: extractCharacters(detail),
    rank: best?.rank ?? null,
    score: best?.score ?? null,
  };
}

async function fetchSubjectDetail(id) {
  const payload = await getText(`https://api.bgm.tv/subject/${id}?responseGroup=large`);
  return JSON.parse(payload);
}

function extractCharacters(detail) {
  return (detail?.crt ?? [])
    .map((entry) => {
      const character = entry?.crt ?? entry?.character ?? entry;
      return {
        name: character?.name_cn || character?.name || "",
        image: coverOf(character),
      };
    })
    .filter((character) => character.name && character.image && !isBanned(character))
    .slice(0, 6);
}

function answerEntry(item) {
  return { name: item.answer, aliases: item.aliases };
}

function answerEntryFromTuple([name, aliases]) {
  return { name, aliases };
}

function rotateChoices(items, correctIndex, count = 8) {
  const correct = items[correctIndex];
  const others = items.filter((_, index) => index !== correctIndex);
  const selected = [correct, ...others.slice(correctIndex % Math.max(1, others.length)).concat(others).slice(0, count - 1)];
  return selected
    .filter(Boolean)
    .slice(0, count)
    .map((item) => ({ id: `img-${item.key}`, label: item.answer, image: item.sceneImage || item.cover }));
}

function makeImageQuestions(items) {
  const questions = [];
  const usable = items.filter((item) => item.cover || item.characters?.length);
  const normalWorld = usable.filter((item) => ["music", "slice", "work", "sports", "comedy"].includes(item.bucket));
  const specialWorld = usable.filter((item) => ["battle", "mecha", "spirit", "weird", "underground"].includes(item.bucket));
  const highScore = usable.filter((item) => Number(item.score ?? 0) > 5);
  const lowerScore = usable.filter((item) => Number(item.score ?? 0) <= 5);

  function imageChoiceFor(item, index = 0) {
    const character = item.characters?.[index % Math.max(1, item.characters.length)];
    return {
      id: `img-${item.key}`,
      label: character?.name || item.answer,
      image: character?.image || item.sceneImage || item.cover,
    };
  }

  function makeMultiQuestion(id, prompt, correctItems, distractors) {
    const correct = correctItems.filter(Boolean).slice(0, 2);
    const pool = [...distractors, ...usable].filter((item) => item && !correct.some((right) => right.key === item.key));
    const selected = [...correct, ...pool].slice(0, 8);
    if (correct.length !== 2 || selected.length !== 8) return;
    questions.push({
      id,
      prompt,
      correctChoiceIds: correct.map((item) => `img-${item.key}`),
      points: 3,
      choices: selected.map((item, index) => imageChoiceFor(item, index)),
    });
  }

  for (let index = 0; index < usable.length; index += 1) {
    const normalA = normalWorld[index % normalWorld.length];
    const normalB = normalWorld[(index + 3) % normalWorld.length];
    makeMultiQuestion(
      `img-normal-${index}`,
      `请在图中的 8 个角色/作品图里选出两个更接近正常世界观、主角没有特殊能力的作品。（第 ${index + 1} 组）`,
      [normalA, normalB],
      specialWorld.slice(index).concat(specialWorld),
    );

    const scoreA = highScore[index % highScore.length];
    const scoreB = highScore[(index + 5) % highScore.length];
    makeMultiQuestion(
      `img-score-${index}`,
      `请在以下 8 个作品中选出两个 Bangumi 评分高于 5.0 的动画。（第 ${index + 1} 组）`,
      [scoreA, scoreB],
      lowerScore.length >= 6 ? lowerScore.slice(index).concat(lowerScore) : usable.slice(index + 7).concat(usable),
    );

    const musicItems = usable.filter((item) => item.bucket === "music");
    const musicA = musicItems[index % musicItems.length];
    const musicB = musicItems[(index + 2) % musicItems.length];
    makeMultiQuestion(
      `img-music-${index}`,
      `请在 8 张图中选出两个和乐队、演奏或音乐社团关系最深的作品。（第 ${index + 1} 组）`,
      [musicA, musicB],
      usable.filter((item) => item.bucket !== "music"),
    );

    const characterKeys = Object.keys(characterClues);
    const first = usable.find((item) => item.key === characterKeys[index % characterKeys.length]);
    const second = usable.find((item) => item.key === characterKeys[(index + 4) % characterKeys.length]);
    makeMultiQuestion(
      `img-character-${index}`,
      `请在 8 张图中选出两个能对应这些角色线索的作品：${first ? characterClues[first.key] : "角色群像"}；${second ? characterClues[second.key] : "角色群像"}。（第 ${index + 1} 组）`,
      [first, second],
      usable.slice(index + 11).concat(usable),
    );
  }

  return questions.slice(0, TARGET_PER_TYPE);
}

function makeFillQuestions(items) {
  const questionVariants = [
    (prompt) => prompt,
    (prompt) => `${prompt} 可以写中文名、常用外号或简称。`,
    (prompt) => `${prompt} 尽量来自不同作品，重复作品不重复计分。`,
    (prompt) => `${prompt} 写出你最确定的 5 个即可。`,
    (prompt) => `${prompt} 不需要解释，只写答案。`,
    (prompt) => `${prompt} 答案之间用逗号、顿号或换行分隔。`,
    (prompt) => `${prompt} 只要命中常见译名或外号即可。`,
    (prompt) => `${prompt} 请避免同一作品里重复举例。`,
    (prompt) => `${prompt} 写不全也可以先写你知道的。`,
    (prompt) => `${prompt} 以动画观众常用叫法为准。`,
    (prompt) => `${prompt} 可以混用中文、英文或日文常见称呼。`,
    (prompt) => `${prompt} 不要求排序。`,
    (prompt) => `${prompt} 请写角色名或作品名，不用写出处说明。`,
    (prompt) => `${prompt} 系统会按别名和简称做模糊匹配。`,
    (prompt) => `${prompt} 这一题更考验冷门记忆。`,
    (prompt) => `${prompt} 送分答案和冷门答案都可以。`,
    (prompt) => `${prompt} 如果有多个译名，写任意常见译名即可。`,
    (prompt) => `${prompt} 不要写解释性句子。`,
    (prompt) => `${prompt} 写满 5 个更稳。`,
    (prompt) => `${prompt} 作品或角色外号也会尝试匹配。`,
  ];
  const questions = [];
  for (const group of specialtyFillGroups) {
    questionVariants.forEach((variant, index) => {
      questions.push({
        id: `fill-special-${group.id}-${index}`,
        prompt: variant(group.prompt),
        acceptedAnswers: group.answers.map(answerEntryFromTuple),
        requiredCount: group.requiredCount,
        points: 1,
      });
    });
  }
  while (questions.length < TARGET_PER_TYPE) {
    const group = specialtyFillGroups[questions.length % specialtyFillGroups.length];
    const round = Math.floor(questions.length / specialtyFillGroups.length);
    questions.push({
      id: `fill-special-extra-${group.id}-${round}`,
      prompt: `${group.prompt} 这一题按常见 ACG 讨论口径判定，别名和简称可算。（变体 ${round + 1}）`,
      acceptedAnswers: group.answers.map(answerEntryFromTuple),
      requiredCount: group.requiredCount,
      points: 1,
    });
  }
  const seen = new Set();
  return questions.filter((question) => {
    if (seen.has(question.prompt)) return false;
    seen.add(question.prompt);
    return true;
  }).slice(0, TARGET_PER_TYPE);
}

function makePixelQuestions(items) {
  const usable = items.filter((item) => item.sceneImage || item.cover);
  const questions = [];
  for (const item of usable) {
    for (const variant of ["画面线索", "作品气质", "视觉记忆"]) {
      questions.push({
        id: `pixel-${variant}-${item.key}`,
        prompt: `色块逐步揭晓：根据${variant}猜这部动画。（第 ${questions.length + 1} 组）`,
        image: item.sceneImage || item.cover,
        answer: item.answer,
        aliases: item.aliases,
        maxAttempts: 6,
      });
    }
  }
  while (questions.length < TARGET_PER_TYPE) {
    const item = usable[questions.length % usable.length];
    questions.push({
      id: `pixel-extra-${questions.length}-${item.key}`,
      prompt: `色块逐步揭晓：这张动画相关图片对应哪部作品？（第 ${questions.length + 1} 组）`,
      image: item.sceneImage || item.cover,
      answer: item.answer,
      aliases: item.aliases,
      maxAttempts: 6,
    });
  }
  return questions.slice(0, TARGET_PER_TYPE);
}

function buildQuizSets(items) {
  const clean = items.filter((item) => item.cover && !isBanned(item));
  const quizSet = {
    id: "bangumi-random-pool",
    title: "Bangumi 随机大题库",
    description: "由 Bangumi 动画条目批量生成，进入挑战时随机抽题。",
    enabled: true,
    fillBlanks: makeFillQuestions(clean),
    imageChoices: makeImageQuestions(clean),
    pixelReveals: makePixelQuestions(clean),
  };
  return [quizSet];
}

async function main() {
  const fetched = [];
  for (const item of subjects.filter((subject) => !isBanned(subject))) {
    try {
      fetched.push(await searchSubject(item));
      await sleep(250);
    } catch (error) {
      console.warn(`${item.keyword}: ${error.message}`);
    }
  }

  const usable = fetched.filter((item) => item.cover && !isBanned(item));
  if (usable.length === 0) {
    throw new Error("No Bangumi subjects with cover images were fetched; keeping the existing generated quiz file unchanged.");
  }

  const quizSets = buildQuizSets(usable);
  const source = `// Generated by scripts/fetch-bangumi-quiz.mjs\n// Source: Bangumi subject search. Images use remote Bangumi image URLs when available.\n\nconst generatedQuizSets = ${JSON.stringify(quizSets, null, 2)};\n\nexport default generatedQuizSets;\n`;

  await mkdir(path.dirname(OUT_FILE), { recursive: true });
  await writeFile(OUT_FILE, source, "utf8");
  console.log(`Wrote ${OUT_FILE}`);
  console.log(`Fetched ${usable.length}/${subjects.filter((subject) => !isBanned(subject)).length} usable subjects.`);
  console.log(`Generated ${quizSets[0].fillBlanks.length} fill, ${quizSets[0].imageChoices.length} image, ${quizSets[0].pixelReveals.length} pixel questions.`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
