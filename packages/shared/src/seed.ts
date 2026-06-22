import { containsBannedContent } from "./answer.js";
import { legacyImageChoices, legacyPixelReveals } from "./legacy-media.js";
import { realCharacterImages, realCoverImages } from "./real-images.js";
import type { Character, ImageAsset, Question, QuestionAnswer, SeedData, Subject } from "./types.js";

type SubjectSeed = {
  id: string;
  score: number;
  titleCn: string;
  aliases: string[];
  tags: string[];
};

type CharacterSeed = {
  id: string;
  subjectId: string;
  name: string;
  aliases: string[];
  attributes: string[];
  ordinary: boolean;
};

type AnswerSeed = [text: string, aliases: string[], group: string];

type FillGroup = {
  tag: string;
  prompt: string;
  answers: AnswerSeed[];
  difficulty?: "easy" | "normal" | "hard";
};

function hashText(value: string) {
  let hash = 2166136261;
  for (const char of value) {
    hash ^= char.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash >>> 0);
}

function realImage(kind: "cover" | "character" | "screenshot" | "crop", slug: string, offset = 0) {
  const pool = kind === "character" ? realCharacterImages : realCoverImages;
  return pool[(hashText(`${kind}:${slug}`) + offset) % pool.length];
}

const subjectsBase: SubjectSeed[] = [
  { id: "hibike", score: 8.1, titleCn: "吹响吧！上低音号", aliases: ["京吹", "吹响吧上低音号", "上低音号"], tags: ["music", "normal-world", "club"] },
  { id: "k-on", score: 7.8, titleCn: "轻音少女", aliases: ["K-ON", "轻音"], tags: ["music", "normal-world", "club"] },
  { id: "bocchi", score: 8.2, titleCn: "孤独摇滚！", aliases: ["波奇", "Bocchi the Rock"], tags: ["music", "normal-world", "band"] },
  { id: "shirobako", score: 8.3, titleCn: "白箱", aliases: ["SHIROBAKO"], tags: ["work", "normal-world", "anime-industry"] },
  { id: "yuru-camp", score: 7.9, titleCn: "摇曳露营", aliases: ["露营", "Yuru Camp"], tags: ["slice", "normal-world", "outdoor"] },
  { id: "non-non-biyori", score: 8.0, titleCn: "悠哉日常大王", aliases: ["喵帕斯"], tags: ["slice", "normal-world", "rural"] },
  { id: "barakamon", score: 7.7, titleCn: "元气囝仔", aliases: ["Barakamon"], tags: ["slice", "normal-world", "island"] },
  { id: "ping-pong", score: 8.5, titleCn: "乒乓", aliases: ["Ping Pong The Animation"], tags: ["sports", "normal-world", "competition"] },
  { id: "odd-taxi", score: 8.1, titleCn: "奇巧计程车", aliases: ["ODDTAXI"], tags: ["mystery", "normal-world", "crime"] },
  { id: "march-lion", score: 8.4, titleCn: "三月的狮子", aliases: ["3月的狮子"], tags: ["quiet", "normal-world", "shogi"] },
  { id: "nana", score: 8.0, titleCn: "NANA", aliases: ["娜娜"], tags: ["music", "normal-world", "adult"] },
  { id: "beck", score: 7.6, titleCn: "BECK", aliases: ["摇滚新乐团"], tags: ["music", "normal-world", "band"] },
  { id: "chihayafuru", score: 8.0, titleCn: "花牌情缘", aliases: ["歌牌情缘"], tags: ["sports", "normal-world", "karuta"] },
  { id: "nodame", score: 7.9, titleCn: "交响情人梦", aliases: ["Nodame Cantabile"], tags: ["music", "normal-world", "live-action-before-anime"] },
  { id: "gokusen", score: 6.6, titleCn: "极道鲜师", aliases: ["Gokusen"], tags: ["comedy", "normal-world", "live-action-before-anime"] },
  { id: "liar-game", score: 6.1, titleCn: "欺诈游戏", aliases: ["诈欺游戏", "Liar Game"], tags: ["mystery", "normal-world", "live-action-before-anime"] },
  { id: "hana-yori", score: 6.5, titleCn: "花样男子", aliases: ["流星花园"], tags: ["romance", "normal-world", "live-action-before-anime"] },
  { id: "kodoku", score: 6.4, titleCn: "孤独的美食家", aliases: ["Kodoku no Gourmet"], tags: ["food", "normal-world", "live-action-before-anime"] },
  { id: "spring-night", score: 6.6, titleCn: "春宵苦短，少女前进吧！", aliases: ["春宵苦短少女前进吧"], tags: ["movie", "normal-world", "season-title"] },
  { id: "winter-garden", score: 5.8, titleCn: "冬季花园", aliases: ["Winter Garden"], tags: ["slice", "normal-world", "season-title"] },
  { id: "autumn-memory", score: 5.7, titleCn: "秋之回忆", aliases: ["Memories Off"], tags: ["romance", "normal-world", "season-title"] },
  { id: "summer-colors", score: 5.9, titleCn: "夏色奇迹", aliases: ["夏色キセキ"], tags: ["slice", "normal-world", "season-title"] },
  { id: "natsume", score: 8.2, titleCn: "夏目友人帐", aliases: ["夏目"], tags: ["spirit", "supernatural", "season-title"] },
  { id: "summer-render", score: 7.6, titleCn: "夏日重现", aliases: ["Summer Time Rendering"], tags: ["mystery", "supernatural", "season-title"] },
  { id: "haruhi", score: 7.8, titleCn: "凉宫春日的忧郁", aliases: ["凉宫春日", "Haruhi"], tags: ["school", "supernatural", "season-title"] },
  { id: "mononoke", score: 8.0, titleCn: "物怪", aliases: ["Mononoke"], tags: ["spirit", "supernatural", "weird"] },
  { id: "mushishi", score: 8.5, titleCn: "虫师", aliases: ["Mushishi"], tags: ["spirit", "supernatural", "quiet"] },
  { id: "madoka", score: 8.0, titleCn: "魔法少女小圆", aliases: ["小圆", "魔圆"], tags: ["magic", "supernatural"] },
  { id: "evangelion", score: 8.1, titleCn: "新世纪福音战士", aliases: ["EVA", "Evangelion"], tags: ["mecha", "supernatural"] },
  { id: "code-geass", score: 8.0, titleCn: "反叛的鲁路修", aliases: ["鲁路修", "Code Geass"], tags: ["mecha", "supernatural", "eye-power"] },
  { id: "fullmetal", score: 8.4, titleCn: "钢之炼金术师", aliases: ["钢炼", "Fullmetal Alchemist"], tags: ["battle", "supernatural"] },
  { id: "railgun", score: 7.7, titleCn: "某科学的超电磁炮", aliases: ["超炮", "Railgun"], tags: ["battle", "supernatural"] },
  { id: "naruto", score: 7.4, titleCn: "火影忍者", aliases: ["火影", "Naruto"], tags: ["battle", "supernatural", "eye-power"] },
  { id: "one-piece", score: 7.6, titleCn: "海贼王", aliases: ["航海王", "One Piece"], tags: ["battle", "supernatural"] },
  { id: "demon-slayer", score: 6.9, titleCn: "鬼灭之刃", aliases: ["鬼灭", "Kimetsu no Yaiba"], tags: ["battle", "supernatural"] },
  { id: "fate-zero", score: 8.0, titleCn: "Fate/Zero", aliases: ["命运零点"], tags: ["battle", "supernatural"] },
  { id: "kara-no-kyoukai", score: 7.9, titleCn: "空之境界", aliases: ["空境"], tags: ["battle", "supernatural", "eye-power"] },
  { id: "steins-gate", score: 8.7, titleCn: "命运石之门", aliases: ["石头门", "Steins;Gate"], tags: ["sci-fi", "supernatural", "body-change"] },
  { id: "lain", score: 7.8, titleCn: "玲音", aliases: ["Serial Experiments Lain"], tags: ["weird", "supernatural"] },
  { id: "kaiba", score: 7.7, titleCn: "海马", aliases: ["Kaiba"], tags: ["weird", "supernatural"] },
  { id: "sonny-boy", score: 7.3, titleCn: "Sonny Boy", aliases: ["漂流少年"], tags: ["weird", "supernatural"] },
  { id: "land-lustrous", score: 7.8, titleCn: "宝石之国", aliases: ["Land of the Lustrous"], tags: ["fantasy", "supernatural"] },
  { id: "made-abyss", score: 7.6, titleCn: "来自深渊", aliases: ["Made in Abyss"], tags: ["fantasy", "supernatural"] },
  { id: "xxxholic", score: 7.6, titleCn: "xxxHOLiC", aliases: ["四月一日灵异事件簿"], tags: ["spirit", "supernatural"] },
  { id: "ranma", score: 7.4, titleCn: "乱马1/2", aliases: ["乱马"], tags: ["comedy", "supernatural", "body-change"] },
  { id: "gintama", score: 8.4, titleCn: "银魂", aliases: ["Gintama"], tags: ["comedy", "supernatural"] },
  { id: "konosuba", score: 7.5, titleCn: "为美好的世界献上祝福！", aliases: ["素晴", "Konosuba"], tags: ["comedy", "supernatural"] },
  { id: "sailor-moon", score: 7.0, titleCn: "美少女战士", aliases: ["水手月亮"], tags: ["magic", "supernatural"] },
  { id: "tokyo-ghoul", score: 6.5, titleCn: "东京喰种", aliases: ["东京食尸鬼"], tags: ["battle", "supernatural", "eye-power"] },
  { id: "hunter", score: 8.5, titleCn: "全职猎人", aliases: ["猎人", "HUNTER×HUNTER"], tags: ["battle", "supernatural", "eye-power"] },
  { id: "death-note", score: 7.8, titleCn: "死亡笔记", aliases: ["Death Note"], tags: ["mystery", "supernatural"] },
  { id: "spice-wolf", score: 7.6, titleCn: "狼与香辛料", aliases: ["狼辛"], tags: ["fantasy", "supernatural"] },
  { id: "inuyasha", score: 7.2, titleCn: "犬夜叉", aliases: ["Inuyasha"], tags: ["battle", "supernatural", "long-haired-male"] },
  { id: "yu-yu", score: 7.6, titleCn: "幽游白书", aliases: ["幽白"], tags: ["battle", "supernatural", "long-haired-male"] },
  { id: "kenshin", score: 7.6, titleCn: "浪客剑心", aliases: ["剑心"], tags: ["battle", "normal-world", "long-haired-male"] },
  { id: "jjk", score: 7.0, titleCn: "咒术回战", aliases: ["咒回"], tags: ["battle", "supernatural", "eye-power"] },
  { id: "bleach", score: 7.2, titleCn: "死神", aliases: ["BLEACH"], tags: ["battle", "supernatural", "long-haired-male"] },
  { id: "baka-test", score: 6.7, titleCn: "笨蛋测验召唤兽", aliases: ["笨测"], tags: ["comedy", "supernatural"] },
  { id: "idolmaster", score: 6.8, titleCn: "偶像大师灰姑娘女孩", aliases: ["偶像大师"], tags: ["music", "normal-world"] },
  { id: "working", score: 7.0, titleCn: "迷糊餐厅", aliases: ["WORKING!!"], tags: ["comedy", "normal-world"] },
  { id: "nozaki", score: 7.4, titleCn: "月刊少女野崎君", aliases: ["野崎君"], tags: ["comedy", "normal-world"] },
  { id: "revolutionary-girl", score: 7.7, titleCn: "少女革命", aliases: ["欧蒂娜"], tags: ["school", "supernatural", "body-change"] },
  { id: "shugo-chara", score: 6.8, titleCn: "守护甜心", aliases: ["守甜"], tags: ["magic", "supernatural", "body-change"] },
  { id: "kampfer", score: 5.5, titleCn: "肯普法", aliases: ["Kampfer"], tags: ["comedy", "supernatural", "body-change"] },
];

const characterBase: CharacterSeed[] = [
  { id: "kumiko", subjectId: "hibike", name: "黄前久美子", aliases: ["久美子"], attributes: ["ordinary", "music"], ordinary: true },
  { id: "reina", subjectId: "hibike", name: "高坂丽奈", aliases: ["丽奈"], attributes: ["ordinary", "music"], ordinary: true },
  { id: "yui", subjectId: "k-on", name: "平泽唯", aliases: ["唯"], attributes: ["ordinary", "music"], ordinary: true },
  { id: "mio", subjectId: "k-on", name: "秋山澪", aliases: ["澪"], attributes: ["ordinary", "music", "long-hair"], ordinary: true },
  { id: "bocchi", subjectId: "bocchi", name: "后藤一里", aliases: ["波奇酱"], attributes: ["ordinary", "music"], ordinary: true },
  { id: "nijika", subjectId: "bocchi", name: "伊地知虹夏", aliases: ["虹夏"], attributes: ["ordinary", "music"], ordinary: true },
  { id: "aoi", subjectId: "shirobako", name: "宫森葵", aliases: ["小葵"], attributes: ["ordinary", "work"], ordinary: true },
  { id: "rin", subjectId: "yuru-camp", name: "志摩凛", aliases: ["凛"], attributes: ["ordinary", "camp"], ordinary: true },
  { id: "nadeshiko", subjectId: "yuru-camp", name: "各务原抚子", aliases: ["抚子"], attributes: ["ordinary", "camp"], ordinary: true },
  { id: "rei", subjectId: "march-lion", name: "桐山零", aliases: ["零"], attributes: ["ordinary", "shogi"], ordinary: true },
  { id: "chihaya", subjectId: "chihayafuru", name: "绫濑千早", aliases: ["千早"], attributes: ["ordinary", "sports"], ordinary: true },
  { id: "smile", subjectId: "ping-pong", name: "月本诚", aliases: ["Smile"], attributes: ["ordinary", "sports"], ordinary: true },
  { id: "ginko", subjectId: "mushishi", name: "银古", aliases: ["虫师"], attributes: ["long-haired-male", "spirit"], ordinary: false },
  { id: "yakumo", subjectId: "rakugo", name: "八云", aliases: ["有乐亭八云"], attributes: ["long-haired-male"], ordinary: false },
  { id: "katsura", subjectId: "gintama", name: "桂小太郎", aliases: ["假发"], attributes: ["long-haired-male"], ordinary: false },
  { id: "sesshomaru", subjectId: "inuyasha", name: "杀生丸", aliases: ["犬夜叉"], attributes: ["long-haired-male"], ordinary: false },
  { id: "kurama", subjectId: "yu-yu", name: "藏马", aliases: ["妖狐藏马"], attributes: ["long-haired-male"], ordinary: false },
  { id: "kenshin", subjectId: "kenshin", name: "绯村剑心", aliases: ["浪客剑心"], attributes: ["long-haired-male"], ordinary: false },
  { id: "diarmuid", subjectId: "fate-zero", name: "迪卢木多", aliases: ["枪兵"], attributes: ["long-haired-male"], ordinary: false },
  { id: "aizen", subjectId: "bleach", name: "蓝染惣右介", aliases: ["蓝染"], attributes: ["long-haired-male"], ordinary: false },
  { id: "lelouch", subjectId: "code-geass", name: "鲁路修", aliases: ["Lelouch", "Geass"], attributes: ["eye-power"], ordinary: false },
  { id: "sasuke", subjectId: "naruto", name: "宇智波佐助", aliases: ["佐助", "写轮眼"], attributes: ["eye-power"], ordinary: false },
  { id: "shiki", subjectId: "kara-no-kyoukai", name: "两仪式", aliases: ["直死之魔眼"], attributes: ["eye-power"], ordinary: false },
  { id: "gojo", subjectId: "jjk", name: "五条悟", aliases: ["六眼"], attributes: ["eye-power"], ordinary: false },
  { id: "kurapika", subjectId: "hunter", name: "酷拉皮卡", aliases: ["火红眼"], attributes: ["eye-power"], ordinary: false },
  { id: "kaneki", subjectId: "tokyo-ghoul", name: "金木研", aliases: ["喰种"], attributes: ["eye-power"], ordinary: false },
  { id: "neji", subjectId: "naruto", name: "日向宁次", aliases: ["白眼"], attributes: ["eye-power"], ordinary: false },
  { id: "ranma", subjectId: "ranma", name: "早乙女乱马", aliases: ["乱马"], attributes: ["body-sex-change"], ordinary: false },
  { id: "utena", subjectId: "revolutionary-girl", name: "天上欧蒂娜", aliases: ["欧蒂娜"], attributes: ["body-sex-change"], ordinary: false },
  { id: "nagihiko", subjectId: "shugo-chara", name: "藤咲凪彦", aliases: ["藤咲抚子"], attributes: ["body-sex-change"], ordinary: false },
  { id: "rukako", subjectId: "steins-gate", name: "漆原琉华", aliases: ["琉华子"], attributes: ["body-sex-change"], ordinary: false },
  { id: "envy", subjectId: "fullmetal", name: "恩维", aliases: ["Envy"], attributes: ["body-sex-change"], ordinary: false },
  { id: "miharu", subjectId: "kampfer", name: "鸟羽美波", aliases: ["双马尾"], attributes: ["body-sex-change"], ordinary: false },
  { id: "darkness", subjectId: "konosuba", name: "达克妮斯", aliases: ["Darkness"], attributes: ["masochist"], ordinary: false },
  { id: "saru", subjectId: "gintama", name: "猿飞菖蒲", aliases: ["小猿"], attributes: ["masochist"], ordinary: false },
  { id: "kuroko", subjectId: "railgun", name: "白井黑子", aliases: ["黑子"], attributes: ["masochist"], ordinary: false },
  { id: "himeji", subjectId: "baka-test", name: "姬路瑞希", aliases: ["瑞希"], attributes: ["masochist"], ordinary: false },
  { id: "ranko", subjectId: "idolmaster", name: "神崎兰子", aliases: ["兰子"], attributes: ["masochist"], ordinary: false },
  { id: "aoi-yamada", subjectId: "working", name: "山田葵", aliases: ["迷糊餐厅"], attributes: ["masochist"], ordinary: false },
  { id: "chiyo", subjectId: "nozaki", name: "佐仓千代", aliases: ["千代"], attributes: ["masochist"], ordinary: false },
];

const referenceFillGroups: FillGroup[] = [
  {
    tag: "body-sex-change",
    prompt: "说出 5 位来自不同作品的、在肉体意义上既当过男人又当过女人的动画角色。",
    answers: [
      ["早乙女乱马", ["乱马", "乱马1/2"], "ranma"],
      ["天上欧蒂娜", ["欧蒂娜", "少女革命"], "revolutionary-girl"],
      ["藤咲凪彦", ["藤咲抚子", "守护甜心"], "shugo-chara"],
      ["漆原琉华", ["琉华子", "Steins;Gate"], "steins-gate"],
      ["恩维", ["Envy", "钢之炼金术师"], "fullmetal"],
      ["鸟羽美波", ["肯普法", "Kampfer"], "kampfer"],
    ],
    difficulty: "hard",
  },
  {
    tag: "long-haired-male",
    prompt: "说出 5 位长发的男性动画角色。",
    answers: [
      ["桂小太郎", ["假发", "银魂"], "gintama"],
      ["杀生丸", ["犬夜叉"], "inuyasha"],
      ["藏马", ["妖狐藏马", "幽游白书"], "yu-yu"],
      ["绯村剑心", ["浪客剑心"], "kenshin"],
      ["迪卢木多", ["Fate/Zero"], "fate-zero"],
      ["蓝染惣右介", ["蓝染", "死神"], "bleach"],
      ["银古", ["虫师"], "mushishi"],
    ],
  },
  {
    tag: "eye-power",
    prompt: "说出 5 位来自不同作品的、眼睛有特殊能力的动画角色。",
    answers: [
      ["宇智波佐助", ["佐助", "写轮眼"], "naruto"],
      ["鲁路修", ["Geass", "反叛的鲁路修"], "code-geass"],
      ["两仪式", ["直死之魔眼", "空之境界"], "kara-no-kyoukai"],
      ["五条悟", ["六眼", "咒术回战"], "jjk"],
      ["酷拉皮卡", ["火红眼", "猎人"], "hunter"],
      ["金木研", ["东京喰种"], "tokyo-ghoul"],
      ["日向宁次", ["白眼", "火影忍者"], "naruto-neji"],
    ],
  },
  {
    tag: "season-title",
    prompt: "说出 5 个标题中带有春、夏、秋或冬的动画名称，每部算一个。",
    answers: [
      ["夏目友人帐", ["夏目"], "natsume"],
      ["春宵苦短，少女前进吧！", ["春宵苦短少女前进吧"], "spring-night"],
      ["冬季花园", ["Winter Garden"], "winter-garden"],
      ["秋之回忆", ["Memories Off"], "autumn-memory"],
      ["夏日重现", ["Summer Time Rendering"], "summer-render"],
      ["凉宫春日的忧郁", ["凉宫春日"], "haruhi"],
      ["夏色奇迹", ["夏色キセキ"], "summer-colors"],
    ],
    difficulty: "easy",
  },
  {
    tag: "live-action-before-anime",
    prompt: "说出 5 个改编真人影视作品比改编动画更早的漫画。",
    answers: [
      ["花样男子", ["流星花园"], "hana-yori"],
      ["交响情人梦", ["Nodame Cantabile"], "nodame"],
      ["极道鲜师", ["Gokusen"], "gokusen"],
      ["欺诈游戏", ["诈欺游戏", "Liar Game"], "liar-game"],
      ["孤独的美食家", ["Kodoku no Gourmet"], "kodoku"],
      ["深夜食堂", ["Shinya Shokudo"], "shinya"],
    ],
    difficulty: "hard",
  },
  {
    tag: "masochist",
    prompt: "说出 5 个属性包含抖 M 的动画角色。",
    answers: [
      ["达克妮斯", ["Darkness", "为美好的世界献上祝福"], "konosuba"],
      ["猿飞菖蒲", ["小猿", "银魂"], "gintama"],
      ["白井黑子", ["黑子", "某科学的超电磁炮"], "railgun"],
      ["姬路瑞希", ["笨蛋测验召唤兽"], "baka-test"],
      ["神崎兰子", ["偶像大师灰姑娘女孩"], "idolmaster"],
      ["山田葵", ["迷糊餐厅"], "working"],
      ["佐仓千代", ["月刊少女野崎君"], "nozaki"],
    ],
  },
];

const listingPromptStyles = [
  (prompt: string) => `${prompt} 先写下你第一时间想到的名字。`,
  (prompt: string) => `给你 10 秒钟，${prompt.replace(/^说出\s*/, "写出 ")} 哪一个最先浮现？`,
  (prompt: string) => `不搜索，凭第一反应，${prompt.replace(/^说出\s*/, "列举 ")}`,
  (prompt: string) => `${prompt} 可以写中文名、简称或常见外号。`,
  (prompt: string) => `${prompt} 哪个答案是你最先想到的？`,
  (prompt: string) => `先写最确定的，再补足到 5 个：${prompt}`,
  (prompt: string) => `${prompt} 不需要解释出处，只要名称能明确指向答案。`,
  (prompt: string) => `按动画观众常用叫法作答，${prompt.replace(/^说出\s*/, "写出 ")}`,
  (prompt: string) => `${prompt} 如果有外号或简称，也可以直接写。`,
  (prompt: string) => `从你记得最清楚的角色或作品开始，${prompt.replace(/^说出\s*/, "列出 ")}`,
  (prompt: string) => `${prompt} 其中哪一个你现在还有画面感？`,
  (prompt: string) => `不要纠结完整官方译名，${prompt.replace(/^说出\s*/, "给出 ")}`,
  (prompt: string) => `${prompt} 同一个标准答案重复写只算一次。`,
  (prompt: string) => `请从不同作品和常见称呼里回忆，${prompt.replace(/^说出\s*/, "写出 ")}`,
  (prompt: string) => `${prompt} 你脑海里先跳出来的是哪一个？`,
  (prompt: string) => `把最有把握的 5 个写出来：${prompt}`,
  (prompt: string) => `${prompt} 标点、空格和常见简称不会影响判断。`,
  (prompt: string) => `按你平时会怎么称呼它来写，${prompt.replace(/^说出\s*/, "列举 ")}`,
  (prompt: string) => `${prompt} 不要求排序，先想到哪个就先写哪个。`,
  (prompt: string) => `回忆一下你看过或听过的作品，${prompt.replace(/^说出\s*/, "写出 ")}`,
];

function answer(id: string, text: string, aliases: readonly string[], group: string, subjectId?: string, characterId?: string): QuestionAnswer {
  return { id, text, aliases: [...aliases], answerGroup: group, subjectId, characterId };
}

function makeSubjects(): Subject[] {
  return subjectsBase
    .map((subject, index) => ({
      id: subject.id,
      bangumiId: 1000 + index,
      title: subject.titleCn,
      titleCn: subject.titleCn,
      aliases: subject.aliases,
      score: subject.score,
      tags: subject.tags,
      disabled: false,
    }))
    .filter((item) => !containsBannedContent(item));
}

function makeCharacters(subjects: Subject[]): Character[] {
  const subjectIds = new Set(subjects.map((subject) => subject.id));
  return characterBase
    .filter((character) => subjectIds.has(character.subjectId))
    .map((character) => ({
      id: character.id,
      subjectId: character.subjectId,
      name: character.name,
      aliases: character.aliases,
      imageUrl: realImage("character", `${character.name}-${character.subjectId}`),
      attributes: character.attributes,
      isOrdinaryHuman: character.ordinary,
      isLongHairedMale: character.attributes.includes("long-haired-male"),
      hasEyePower: character.attributes.includes("eye-power"),
      isMasochist: character.attributes.includes("masochist"),
    }))
    .filter((item) => !containsBannedContent(item));
}

function makeImages(subjects: Subject[], characters: Character[]): ImageAsset[] {
  return [
    ...subjects.flatMap((subject) => [
      { id: `cover-${subject.id}`, url: realImage("cover", subject.titleCn), kind: "cover" as const, source: "bangumi-remote", subjectId: subject.id },
      { id: `shot-${subject.id}`, url: realImage("screenshot", `${subject.titleCn}-scene`, 1), kind: "screenshot" as const, source: "bangumi-remote", subjectId: subject.id },
      { id: `crop-${subject.id}`, url: realImage("crop", `${subject.titleCn}-prop-closeup`, 2), kind: "crop" as const, source: "bangumi-remote", subjectId: subject.id },
    ]),
    ...characters.map((character) => ({
      id: `char-${character.id}`,
      url: character.imageUrl,
      kind: "character" as const,
      source: "bangumi-remote",
      subjectId: character.subjectId,
      characterId: character.id,
    })),
  ];
}

function makeFillQuestions(): Question[] {
  const questions: Question[] = [];

  for (let index = 0; questions.length < 120; index += 1) {
    const group = referenceFillGroups[index % referenceFillGroups.length];
    const styleIndex = Math.floor(index / referenceFillGroups.length) % listingPromptStyles.length;
    const answerOffset = index % group.answers.length;
    const rotatedAnswers = [...group.answers.slice(answerOffset), ...group.answers.slice(0, answerOffset)];

    questions.push({
      id: `fill-${String(index + 1).padStart(3, "0")}-${group.tag}`,
      type: "fill",
      prompt: listingPromptStyles[styleIndex](group.prompt),
      difficulty: group.difficulty ?? (styleIndex % 5 === 0 ? "easy" : styleIndex % 3 === 0 ? "hard" : "normal"),
      tags: ["reference-fill", group.tag],
      enabled: true,
      points: 1,
      requiredCount: 5,
      source: "question-bank-design",
      answers: rotatedAnswers.map(([text, aliases, answerGroup], answerIndex) =>
        answer(`ans-${group.tag}-${index}-${answerIndex}`, text, aliases, answerGroup, answerGroup),
      ),
      choices: [],
    });
  }
  return questions;
}

function imageKindFromUrl(url: string) {
  return url.includes("/crt/") ? ("character" as const) : ("cover" as const);
}

function choice(id: string, imageUrl: string, imageKind: "character" | "screenshot" | "crop" | "cover", isCorrect: boolean, label?: string, subjectId?: string, characterId?: string) {
  return { id, imageUrl, imageKind, label, isCorrect, subjectId, characterId };
}

function makeChoiceQuestions(): Question[] {
  return legacyImageChoices.map((legacy, index) => {
    const correctIds = new Set<string>(legacy.correctChoiceIds);
    return {
      id: `choice-${legacy.id}`,
      type: "choice",
      prompt: legacy.prompt,
      difficulty: index % 5 === 0 ? "easy" : index % 3 === 0 ? "hard" : "normal",
      tags: ["new-choice", "legacy-bound-media"],
      enabled: true,
      points: 4,
      requiredCount: legacy.correctChoiceIds.length,
      source: "legacy-bangumi-media",
      answers: [],
      choices: legacy.choices.map((item) =>
        choice(`choice-${legacy.id}-${item.id}`, item.image, imageKindFromUrl(item.image), correctIds.has(item.id), item.label),
      ),
    };
  });
}

function makePixelQuestions(): Question[] {
  return legacyPixelReveals.map((legacy, index) => ({
    id: `pixel-${index + 1}-${legacy.id}`,
    type: "pixel",
    prompt: legacy.prompt,
    difficulty: index % 4 === 0 ? "easy" : "normal",
    tags: ["new-pixel", "legacy-bound-media"],
    enabled: true,
    points: 4,
    requiredCount: 1,
    maxAttempts: 4,
    source: "legacy-bangumi-media",
    answers: [answer(`pixel-answer-${index}`, legacy.answer, legacy.aliases, legacy.answer)],
    choices: [],
    imageUrl: legacy.image,
  }));
}

function uniqueQuestions(questions: Question[]) {
  const seen = new Set<string>();
  return questions.filter((question) => {
    const key = `${question.type}:${question.prompt}`;
    if (seen.has(key) || containsBannedContent(question)) return false;
    seen.add(key);
    return true;
  });
}

export function createSeedData(): SeedData {
  const subjects = makeSubjects();
  const characters = makeCharacters(subjects);
  const images = makeImages(subjects, characters);
  const questions = [
    ...makeFillQuestions(),
    ...makeChoiceQuestions(),
    ...makePixelQuestions(),
  ].filter((question) => !containsBannedContent(question));
  return { subjects, characters, images, questions };
}
