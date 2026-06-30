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

type FillMotif = {
  tag: string;
  prompts: string[];
  answers: AnswerSeed[];
  difficulty?: "easy" | "normal" | "hard";
};

const concreteFillMotifs: FillMotif[] = [
  {
    "tag": "rain",
    "prompts": [
      "写出 3 部让你记住“下雨天”画面的动画。你最先想到的是哪一段？",
      "列举 3 部雨声、伞或湿漉漉街道很有存在感的动画。",
      "不搜索，先写 3 部一提到雨景就会浮现出来的动画。"
    ],
    "answers": [
      [
        "言叶之庭",
        [
          "言叶庭",
          "The Garden of Words"
        ],
        "garden-words"
      ],
      [
        "天气之子",
        [
          "天気の子"
        ],
        "weathering"
      ],
      [
        "你的名字。",
        [
          "你的名字",
          "君名"
        ],
        "your-name"
      ],
      [
        "秒速5厘米",
        [
          "秒速五厘米"
        ],
        "5cm"
      ],
      [
        "狼的孩子雨和雪",
        [
          "狼孩雨和雪"
        ],
        "wolf-children"
      ],
      [
        "悠哉日常大王",
        [
          "喵帕斯"
        ],
        "non-non"
      ]
    ]
  },
  {
    "tag": "ramen",
    "prompts": [
      "写出 3 部出现过拉面或深夜吃面画面的动画。哪一碗你还记得？",
      "列举 3 部让你想到热汤面、店铺吧台或夜宵气味的动画。",
      "先凭直觉写 3 部和拉面场景有关的动画。"
    ],
    "answers": [
      [
        "火影忍者",
        [
          "火影"
        ],
        "naruto"
      ],
      [
        "爱吃拉面的小泉同学",
        [
          "小泉同学"
        ],
        "koizumi"
      ],
      [
        "异世界食堂",
        [
          "异世界餐厅"
        ],
        "isekai-shokudo"
      ],
      [
        "卫宫家今天的饭",
        [
          "卫宫饭"
        ],
        "emiya-gohan"
      ],
      [
        "幸腹涂鸦",
        [
          "幸福光斑"
        ],
        "koufuku-graffiti"
      ],
      [
        "中华小当家",
        [
          "中华一番"
        ],
        "chuuka-ichiban"
      ]
    ]
  },
  {
    "tag": "roof",
    "prompts": [
      "列举 3 部让你记住天台场景的动画。你脑海里先出现的是谁？",
      "写出 3 部角色在屋顶聊天、沉默或摊牌的动画。",
      "给你 10 秒，写 3 部一想到“学校天台”就浮现的动画。"
    ],
    "answers": [
      [
        "凉宫春日的忧郁",
        [
          "凉宫"
        ],
        "haruhi"
      ],
      [
        "龙与虎",
        [
          "虎与龙"
        ],
        "toradora"
      ],
      [
        "月刊少女野崎君",
        [
          "野崎君"
        ],
        "nozaki"
      ],
      [
        "中二病也要谈恋爱！",
        [
          "中二恋"
        ],
        "chunibyo"
      ],
      [
        "Just Because!",
        [
          "JB"
        ],
        "just-because"
      ],
      [
        "堀与宫村",
        [
          "堀宫"
        ],
        "horimiya"
      ]
    ]
  },
  {
    "tag": "train",
    "prompts": [
      "写出 3 部和列车、车窗或站台移动感有关的动画。",
      "列举 3 部让你记住电车经过画面的动画。",
      "先写 3 部一想到列车就能连到某段剧情的动画。"
    ],
    "answers": [
          [
                "秒速5厘米",
                [
                      "秒速五厘米"
                ],
                "5cm"
          ],
          [
                "你的名字。",
                [
                      "君名"
                ],
                "your-name"
          ],
          [
                "银河铁道999",
                [
                      "Galaxy Express 999"
                ],
                "galaxy-express-999"
          ],
          [
                "银河铁道之夜",
                [
                      "Night on the Galactic Railroad"
                ],
                "galactic-railroad"
          ],
          [
                "甲铁城的卡巴内瑞",
                [
                      "甲铁城"
                ],
                "kabaneri"
          ],
          [
                "铁子之旅",
                [
                      "Tetsuko no Tabi"
                ],
                "tetsuko"
          ]
    ]
  },
  {
    "tag": "station",
    "prompts": [
      "写出 3 部让你记住车站相遇或分别场景的动画。",
      "列举 3 部车站不是背景板、而是情绪入口的动画。",
      "不搜索，写 3 部你能想起站台画面的动画。"
    ],
    "answers": [
      [
        "月色真美",
        [
          "月色真美"
        ],
        "tsuki"
      ],
      [
        "Clannad",
        [
          "CL"
        ],
        "clannad"
      ],
      [
        "四月是你的谎言",
        [
          "四谎"
        ],
        "your-lie"
      ],
      [
        "蜂蜜与四叶草",
        [
          "蜂四"
        ],
        "hachikuro"
      ],
      [
        "Just Because!",
        [
          "JB"
        ],
        "just-because"
      ],
      [
        "坂道上的阿波罗",
        [
          "坂道阿波罗"
        ],
        "apollo"
      ]
    ]
  },
  {
    "tag": "festival",
    "prompts": [
      "列举 3 部有夏日祭典、摊位或浴衣画面的动画。",
      "写出 3 部一想到祭典灯光就会浮现的动画。",
      "先写 3 部你记得有烟火前后祭典氛围的动画。"
    ],
    "answers": [
      [
        "冰菓",
        [
          "Hyouka"
        ],
        "hyouka"
      ],
      [
        "未闻花名",
        [
          "那朵花"
        ],
        "anohana"
      ],
      [
        "玉子市场",
        [
          "Tamako Market"
        ],
        "tamako"
      ],
      [
        "月色真美",
        [
          "月色"
        ],
        "tsuki"
      ],
      [
        "夏目友人帐",
        [
          "夏目"
        ],
        "natsume"
      ],
      [
        "辉夜大小姐想让我告白",
        [
          "辉夜"
        ],
        "kaguya"
      ]
    ]
  },
  {
    "tag": "umbrella",
    "prompts": [
      "写出 3 部让你记住雨伞这个道具的动画。",
      "列举 3 部伞在角色关系里很有存在感的动画。",
      "先写 3 部一把伞能带出画面的动画。"
    ],
    "answers": [
      [
        "天气之子",
        [
          "天気の子"
        ],
        "weathering"
      ],
      [
        "言叶之庭",
        [
          "言叶庭"
        ],
        "garden-words"
      ],
      [
        "冰菓",
        [
          "Hyouka"
        ],
        "hyouka"
      ],
      [
        "邻座的怪同学",
        [
          "怪同学"
        ],
        "tonari"
      ],
      [
        "恋如雨止",
        [
          "恋雨"
        ],
        "koiame"
      ],
      [
        "堀与宫村",
        [
          "堀宫"
        ],
        "horimiya"
      ]
    ]
  },
  {
    "tag": "mask",
    "prompts": [
      "列举 3 部让你记住面具、假面或遮脸意象的动画。",
      "写出 3 部面具不是纯装饰、会牵出角色或世界观的动画。",
      "先写 3 部你能想起面具特写的动画。"
    ],
    "answers": [
      [
        "夏目友人帐",
        [
          "夏目"
        ],
        "natsume"
      ],
      [
        "鬼灯的冷彻",
        [
          "鬼灯"
        ],
        "hoozuki"
      ],
      [
        "物怪",
        [
          "Mononoke"
        ],
        "mononoke"
      ],
      [
        "野良神",
        [
          "Noragami"
        ],
        "noragami"
      ],
      [
        "有顶天家族",
        [
          "有顶天"
        ],
        "uchoten"
      ],
      [
        "公主代理人",
        [
          "Princess Principal"
        ],
        "princess-principal"
      ]
    ]
  },
  {
    "tag": "letter",
    "prompts": [
      "写出 3 部信件、留言或写下的话很重要的动画。",
      "列举 3 部纸上的文字推动过情绪或剧情的动画。",
      "先写 3 部你记得有人认真读信或写信的动画。"
    ],
    "answers": [
      [
        "紫罗兰永恒花园",
        [
          "紫罗兰"
        ],
        "violet"
      ],
      [
        "青春猪头少年不会梦到兔女郎学姐",
        [
          "青猪"
        ],
        "bunny-girl"
      ],
      [
        "未闻花名",
        [
          "那朵花"
        ],
        "anohana"
      ],
      [
        "四月是你的谎言",
        [
          "四谎"
        ],
        "your-lie"
      ],
      [
        "CLANNAD",
        [
          "团子大家族"
        ],
        "clannad"
      ],
      [
        "蜂蜜与四叶草",
        [
          "蜂四"
        ],
        "hachikuro"
      ]
    ]
  },
  {
    "tag": "guitar",
    "prompts": [
      "列举 3 部吉他、贝斯或乐队排练很有画面的动画。",
      "写出 3 部角色拿起乐器后气氛会变的动画。",
      "先写 3 部一想到舞台音箱就会浮现的动画。"
    ],
    "answers": [
      [
        "轻音少女",
        [
          "K-ON",
          "轻音"
        ],
        "k-on"
      ],
      [
        "孤独摇滚！",
        [
          "波奇",
          "Bocchi the Rock"
        ],
        "bocchi"
      ],
      [
        "BanG Dream!",
        [
          "邦邦"
        ],
        "bang-dream"
      ],
      [
        "NANA",
        [
          "娜娜"
        ],
        "nana"
      ],
      [
        "BECK",
        [
          "摇滚新乐团"
        ],
        "beck"
      ],
      [
        "SHOW BY ROCK!!",
        [
          "SB69"
        ],
        "show-by-rock"
      ]
    ]
  },
  {
    "tag": "camera",
    "prompts": [
      "写出 3 部相机、照片或取景动作让你记住的动画。",
      "列举 3 部照片承载过回忆或关系变化的动画。",
      "先写 3 部你能想起拍照画面的动画。"
    ],
    "answers": [
          [
                "玉响",
                [
                      "たまゆら"
                ],
                "tamayura"
          ],
          [
                "Just Because!",
                [
                      "JB"
                ],
                "just-because"
          ],
          [
                "月色真美",
                [
                      "月色"
                ],
                "tsuki"
          ],
          [
                "一周的朋友。",
                [
                      "一周朋友"
                ],
                "isshuukan"
          ],
          [
                "冰菓",
                [
                      "Hyouka"
                ],
                "hyouka"
          ],
          [
                "夏色奇迹",
                [
                      "夏色キセキ"
                ],
                "natsuiro"
          ]
    ]
  },
  {
    "tag": "bicycle",
    "prompts": [
      "列举 3 部自行车或骑车路上的画面让你有印象的动画。",
      "写出 3 部角色骑车经过街道、海边或坡道的动画。",
      "先写 3 部一想到自行车就能连到镜头的动画。"
    ],
    "answers": [
      [
        "飙速宅男",
        [
          "弱虫踏板"
        ],
        "yowapeda"
      ],
      [
        "南镰仓高校女子自行车社",
        [
          "南镰仓自行车社"
        ],
        "minami-kamakura"
      ],
      [
        "摇曳露营",
        [
          "露营"
        ],
        "yuru-camp"
      ],
      [
        "秒速5厘米",
        [
          "秒速五厘米"
        ],
        "5cm"
      ],
      [
        "月色真美",
        [
          "月色"
        ],
        "tsuki"
      ],
      [
        "放学后海堤日记",
        [
          "海堤日记"
        ],
        "teibou"
      ]
    ]
  },
  {
    "tag": "library",
    "prompts": [
      "写出 3 部图书馆、书架或借书场景让你记住的动画。",
      "列举 3 部书本和角色关系有牵连的动画。",
      "先写 3 部一想到安静书架就浮现的动画。"
    ],
    "answers": [
      [
        "文学少女",
        [
          "文学少女"
        ],
        "bungaku"
      ],
      [
        "冰菓",
        [
          "Hyouka"
        ],
        "hyouka"
      ],
      [
        "GOSICK",
        [
          "哥特萝莉侦探事件簿"
        ],
        "gosick"
      ],
      [
        "神的记事本",
        [
          "神记"
        ],
        "kamisama-note"
      ],
      [
        "心灵想要大声呼喊",
        [
          "心欲呼喊"
        ],
        "kokosake"
      ],
      [
        "电波女与青春男",
        [
          "电波女"
        ],
        "denpa"
      ]
    ]
  },
  {
    "tag": "aquarium",
    "prompts": [
      "列举 3 部水族馆、水槽或海洋展厅画面让你记住的动画。",
      "写出 3 部水面光影和角色心情贴在一起的动画。",
      "先写 3 部你能想起蓝色水族馆画面的动画。"
    ],
    "answers": [
      [
        "白沙的水族馆",
        [
          "白沙水族馆"
        ],
        "aquatope"
      ],
      [
        "企鹅公路",
        [
          "Penguin Highway"
        ],
        "penguin"
      ],
      [
        "海月姬",
        [
          "水母公主"
        ],
        "kuragehime"
      ],
      [
        "Free!",
        [
          "男子游泳部"
        ],
        "free"
      ],
      [
        "来自风平浪静的明天",
        [
          "来自风平浪静"
        ],
        "nagi-asu"
      ],
      [
        "蓝海少女！",
        [
          "Amanchu"
        ],
        "amanchu"
      ]
    ]
  },
  {
    "tag": "shrine",
    "prompts": [
      "写出 3 部神社、鸟居或参拜场景很有记忆点的动画。",
      "列举 3 部神社不只是背景、还连着角色秘密的动画。",
      "先写 3 部一想到鸟居就浮现的动画。"
    ],
    "answers": [
      [
        "你的名字。",
        [
          "君名"
        ],
        "your-name"
      ],
      [
        "夏目友人帐",
        [
          "夏目"
        ],
        "natsume"
      ],
      [
        "花开伊吕波",
        [
          "花开物语"
        ],
        "hanasaku"
      ],
      [
        "稻荷恋之歌",
        [
          "稻荷恋"
        ],
        "inari"
      ],
      [
        "有顶天家族",
        [
          "有顶天"
        ],
        "uchoten"
      ],
      [
        "野良神",
        [
          "Noragami"
        ],
        "noragami"
      ]
    ]
  },
  {
    "tag": "snow",
    "prompts": [
      "列举 3 部让你记住雪夜或积雪街道的动画。",
      "写出 3 部雪景和角色心情绑得很紧的动画。",
      "先写 3 部一想到白色冬天就会浮现的动画。"
    ],
    "answers": [
      [
        "狼的孩子雨和雪",
        [
          "狼孩雨和雪"
        ],
        "wolf-children"
      ],
      [
        "凉宫春日的消失",
        [
          "凉宫消失"
        ],
        "haruhi-movie"
      ],
      [
        "四月是你的谎言",
        [
          "四谎"
        ],
        "your-lie"
      ],
      [
        "三月的狮子",
        [
          "3月的狮子"
        ],
        "march-lion"
      ],
      [
        "吹响吧！上低音号",
        [
          "京吹",
          "上低音号"
        ],
        "hibike"
      ],
      [
        "CLANNAD AFTER STORY",
        [
          "CLAS"
        ],
        "clannad-as"
      ]
    ]
  },
  {
    "tag": "sea",
    "prompts": [
      "写出 3 部海边、堤岸或潮声很有存在感的动画。",
      "列举 3 部大海不是单纯背景的动画。",
      "先写 3 部你记得有海风和水面画面的动画。"
    ],
    "answers": [
      [
        "来自风平浪静的明天",
        [
          "风平浪静"
        ],
        "nagi-asu"
      ],
      [
        "放学后海堤日记",
        [
          "海堤日记"
        ],
        "teibou"
      ],
      [
        "碧蓝之海",
        [
          "Grand Blue"
        ],
        "grand-blue"
      ],
      [
        "Free!",
        [
          "男子游泳部"
        ],
        "free"
      ],
      [
        "海兽之子",
        [
          "Children of the Sea"
        ],
        "kaiju-no-kodomo"
      ],
      [
        "蓝海少女！",
        [
          "Amanchu"
        ],
        "amanchu"
      ]
    ]
  },
  {
    "tag": "classroom",
    "prompts": [
      "列举 3 部教室里的座位、黑板或课间气氛让你记住的动画。",
      "写出 3 部教室场景能直接带出角色关系的动画。",
      "先写 3 部一想到普通教室就浮现的动画。"
    ],
    "answers": [
      [
        "日常",
        [
          "Nichijou"
        ],
        "nichijou"
      ],
      [
        "男子高中生的日常",
        [
          "男高"
        ],
        "danshi"
      ],
      [
        "轻音少女",
        [
          "K-ON"
        ],
        "k-on"
      ],
      [
        "冰菓",
        [
          "Hyouka"
        ],
        "hyouka"
      ],
      [
        "月刊少女野崎君",
        [
          "野崎君"
        ],
        "nozaki"
      ],
      [
        "辉夜大小姐想让我告白",
        [
          "辉夜"
        ],
        "kaguya"
      ]
    ]
  },
  {
    "tag": "convenience",
    "prompts": [
      "写出 3 部便利店或夜晚小店场景让你有印象的动画。",
      "列举 3 部角色在便利店买东西、碰面或停留的动画。",
      "先写 3 部一想到便利店灯光就浮现的动画。"
    ],
    "answers": [
      [
        "奇巧计程车",
        [
          "ODDTAXI"
        ],
        "odd-taxi"
      ],
      [
        "摇曳露营",
        [
          "露营"
        ],
        "yuru-camp"
      ],
      [
        "幸运星",
        [
          "Lucky Star"
        ],
        "lucky-star"
      ],
      [
        "日常",
        [
          "Nichijou"
        ],
        "nichijou"
      ],
      [
        "月色真美",
        [
          "月色"
        ],
        "tsuki"
      ],
      [
        "擅长捉弄的高木同学",
        [
          "高木同学"
        ],
        "takagi"
      ]
    ]
  },
  {
    "tag": "bento",
    "prompts": [
      "列举 3 部便当、饭盒或午餐场景让你记住的动画。",
      "写出 3 部吃饭画面能看出角色关系的动画。",
      "先写 3 部一想到便当盒就能连到剧情的动画。"
    ],
    "answers": [
          [
                "便当",
                [
                      "Ben-To"
                ],
                "ben-to"
          ],
          [
                "轻音少女",
                [
                      "K-ON",
                      "轻音"
                ],
                "k-on"
          ],
          [
                "卫宫家今天的饭",
                [
                      "卫宫饭"
                ],
                "emiya-gohan"
          ],
          [
                "玉子市场",
                [
                      "Tamako Market"
                ],
                "tamako"
          ],
          [
                "幸腹涂鸦",
                [
                      "幸福光斑"
                ],
                "koufuku-graffiti"
          ],
          [
                "小林家的龙女仆",
                [
                      "龙女仆"
                ],
                "maid-dragon"
          ]
    ]
  },
  {
    "tag": "cafe",
    "prompts": [
      "写出 3 部咖啡店、餐厅或店员工作画面很有印象的动画。",
      "列举 3 部店铺空间本身就像角色据点的动画。",
      "先写 3 部一想到吧台或餐桌就浮现的动画。"
    ],
    "answers": [
      [
        "请问您今天要来点兔子吗？",
        [
          "点兔"
        ],
        "gochiusa"
      ],
      [
        "女仆咖啡厅",
        [
          "即使如此小镇依然转动"
        ],
        "soredemo"
      ],
      [
        "白箱",
        [
          "SHIROBAKO"
        ],
        "shirobako"
      ],
      [
        "玉子市场",
        [
          "Tamako Market"
        ],
        "tamako"
      ],
      [
        "Blend S",
        [
          "属性咖啡厅"
        ],
        "blend-s"
      ],
      [
        "Working!!",
        [
          "迷糊餐厅"
        ],
        "working"
      ]
    ]
  },
  {
    "tag": "camping",
    "prompts": [
      "列举 3 部露营、户外炉火或旅行装备让你记住的动画。",
      "写出 3 部在户外吃饭、过夜或看景色的动画。",
      "先写 3 部一想到帐篷和夜空就浮现的动画。"
    ],
    "answers": [
      [
        "摇曳露营",
        [
          "露营"
        ],
        "yuru-camp"
      ],
      [
        "比宇宙更远的地方",
        [
          "宇宙更远"
        ],
        "yorimoi"
      ],
      [
        "悠哉日常大王",
        [
          "喵帕斯"
        ],
        "non-non"
      ],
      [
        "放学后海堤日记",
        [
          "海堤日记"
        ],
        "teibou"
      ],
      [
        "山之音",
        [
          "向山进发"
        ],
        "yama-no-susume"
      ],
      [
        "少女终末旅行",
        [
          "少女终末"
        ],
        "girls-last-tour"
      ]
    ]
  },
  {
    "tag": "club",
    "prompts": [
      "写出 3 部社团活动室、练习或放学后集合很有记忆点的动画。",
      "列举 3 部社团不是摆设、会改变角色关系的动画。",
      "先写 3 部一想到部室就浮现的动画。"
    ],
    "answers": [
      [
        "吹响吧！上低音号",
        [
          "京吹",
          "上低音号"
        ],
        "hibike"
      ],
      [
        "轻音少女",
        [
          "轻音"
        ],
        "k-on"
      ],
      [
        "孤独摇滚！",
        [
          "波奇"
        ],
        "bocchi"
      ],
      [
        "冰菓",
        [
          "古典部"
        ],
        "hyouka"
      ],
      [
        "花牌情缘",
        [
          "歌牌情缘"
        ],
        "chihayafuru"
      ],
      [
        "Free!",
        [
          "男子游泳部"
        ],
        "free"
      ]
    ]
  },
  {
    "tag": "partTime",
    "prompts": [
      "列举 3 部打工、店铺后厨或职场轮班场景让你记住的动画。",
      "写出 3 部角色工作状态比上课更鲜明的动画。",
      "先写 3 部一想到打工服就浮现的动画。"
    ],
    "answers": [
      [
        "Working!!",
        [
          "迷糊餐厅"
        ],
        "working"
      ],
      [
        "花开伊吕波",
        [
          "花开物语"
        ],
        "hanasaku"
      ],
      [
        "女仆咖啡厅",
        [
          "小镇有你"
        ],
        "soredemo"
      ],
      [
        "银之匙",
        [
          "Silver Spoon"
        ],
        "silver-spoon"
      ],
      [
        "白箱",
        [
          "SHIROBAKO"
        ],
        "shirobako"
      ],
      [
        "樱花庄的宠物女孩",
        [
          "樱花庄"
        ],
        "sakurasou"
      ]
    ]
  },
  {
    "tag": "performance",
    "prompts": [
      "写出 3 部舞台、演奏会或现场表演让你记住的动画。",
      "列举 3 部角色上台前后气氛变化很明显的动画。",
      "先写 3 部一想到灯光和掌声就浮现的动画。"
    ],
    "answers": [
      [
        "四月是你的谎言",
        [
          "四谎"
        ],
        "your-lie"
      ],
      [
        "吹响吧！上低音号",
        [
          "京吹"
        ],
        "hibike"
      ],
      [
        "轻音少女",
        [
          "轻音"
        ],
        "k-on"
      ],
      [
        "孤独摇滚！",
        [
          "波奇"
        ],
        "bocchi"
      ],
      [
        "交响情人梦",
        [
          "Nodame"
        ],
        "nodame"
      ],
      [
        "卡罗尔与星期二",
        [
          "Carole & Tuesday"
        ],
        "carole"
      ]
    ]
  },
  {
    "tag": "notebook",
    "prompts": [
      "列举 3 部笔记本、手账或记录本很关键的动画。",
      "写出 3 部写下来的内容会改变剧情或记忆的动画。",
      "先写 3 部一想到翻页和字迹就浮现的动画。"
    ],
    "answers": [
          [
                "死亡笔记",
                [
                      "Death Note"
                ],
                "death-note"
          ],
          [
                "神的记事本",
                [
                      "神记"
                ],
                "kamisama-note"
          ],
          [
                "文学少女",
                [
                      "Bungaku Shoujo"
                ],
                "bungaku"
          ],
          [
                "紫罗兰永恒花园",
                [
                      "紫罗兰"
                ],
                "violet"
          ],
          [
                "冰菓",
                [
                      "Hyouka"
                ],
                "hyouka"
          ],
          [
                "青春猪头少年不会梦到兔女郎学姐",
                [
                      "青猪"
                ],
                "bunny-girl"
          ]
    ]
  },
  {
    "tag": "phone",
    "prompts": [
      "写出 3 部手机信息、通话或未接来电很有记忆点的动画。",
      "列举 3 部角色关系被一条消息推进过的动画。",
      "先写 3 部一想到手机屏幕就浮现的动画。"
    ],
    "answers": [
      [
        "你的名字。",
        [
          "君名"
        ],
        "your-name"
      ],
      [
        "命运石之门",
        [
          "石头门"
        ],
        "steins-gate"
      ],
      [
        "奇巧计程车",
        [
          "ODDTAXI"
        ],
        "odd-taxi"
      ],
      [
        "月色真美",
        [
          "月色"
        ],
        "tsuki"
      ],
      [
        "电波女与青春男",
        [
          "电波女"
        ],
        "denpa"
      ],
      [
        "夏日重现",
        [
          "夏日时光机"
        ],
        "summer-render"
      ]
    ]
  },
  {
    "tag": "bridge",
    "prompts": [
      "列举 3 部桥上、河边或栏杆旁场景让你记住的动画。",
      "写出 3 部桥这个地点承担过相遇、道歉或告别的动画。",
      "先写 3 部你能想起桥边构图的动画。"
    ],
    "answers": [
      [
        "声之形",
        [
          "电影声之形"
        ],
        "koe"
      ],
      [
        "你的名字。",
        [
          "君名"
        ],
        "your-name"
      ],
      [
        "未闻花名",
        [
          "那朵花"
        ],
        "anohana"
      ],
      [
        "三月的狮子",
        [
          "3月的狮子"
        ],
        "march-lion"
      ],
      [
        "来自风平浪静的明天",
        [
          "风平浪静"
        ],
        "nagi-asu"
      ],
      [
        "秒速5厘米",
        [
          "秒速五厘米"
        ],
        "5cm"
      ]
    ]
  },
  {
    "tag": "hospital",
    "prompts": [
      "写出 3 部医院、病房或探病场景让你记住的动画。",
      "列举 3 部病房里的沉默或对话很重要的动画。",
      "先写 3 部一想到白色病房就浮现的动画。"
    ],
    "answers": [
      [
        "四月是你的谎言",
        [
          "四谎"
        ],
        "your-lie"
      ],
      [
        "CLANNAD AFTER STORY",
        [
          "CLAS"
        ],
        "clannad-as"
      ],
      [
        "Angel Beats!",
        [
          "天使的心跳"
        ],
        "angel-beats"
      ],
      [
        "白色相簿2",
        [
          "WA2"
        ],
        "white-album-2"
      ],
      [
        "可塑性记忆",
        [
          "Plastic Memories"
        ],
        "plastic"
      ],
      [
        "声之形",
        [
          "电影声之形"
        ],
        "koe"
      ]
    ]
  },
  {
    "tag": "fireworks",
    "prompts": [
      "列举 3 部烟火、花火大会或夜空光点让你记住的动画。",
      "写出 3 部烟火声后角色关系有变化的动画。",
      "先写 3 部一想到花火就浮现的动画。"
    ],
    "answers": [
      [
        "打上花火",
        [
          "烟花"
        ],
        "uchiage"
      ],
      [
        "未闻花名",
        [
          "那朵花"
        ],
        "anohana"
      ],
      [
        "月色真美",
        [
          "月色"
        ],
        "tsuki"
      ],
      [
        "玉子市场",
        [
          "Tamako Market"
        ],
        "tamako"
      ],
      [
        "夏目友人帐",
        [
          "夏目"
        ],
        "natsume"
      ],
      [
        "辉夜大小姐想让我告白",
        [
          "辉夜"
        ],
        "kaguya"
      ]
    ]
  },
  {
    "tag": "cooking",
    "prompts": [
      "写出 3 部做饭、备菜或厨房画面让你记住的动画。",
      "列举 3 部食物不是摆设、能看出角色生活感的动画。",
      "先写 3 部一想到锅、刀和餐桌就浮现的动画。"
    ],
    "answers": [
      [
        "卫宫家今天的饭",
        [
          "卫宫饭"
        ],
        "emiya-gohan"
      ],
      [
        "异世界食堂",
        [
          "异世界餐厅"
        ],
        "isekai-shokudo"
      ],
      [
        "食戟之灵",
        [
          "食戟"
        ],
        "shokugeki"
      ],
      [
        "小林家的龙女仆",
        [
          "龙女仆"
        ],
        "maid-dragon"
      ],
      [
        "摇曳露营",
        [
          "露营"
        ],
        "yuru-camp"
      ],
      [
        "白熊咖啡厅",
        [
          "白熊咖啡"
        ],
        "polar-bear"
      ]
    ]
  },
  {
    "tag": "pet",
    "prompts": [
      "列举 3 部猫、狗或动物陪伴让你记住的动画。",
      "写出 3 部动物角色或宠物改变了人物关系的动画。",
      "先写 3 部一想到宠物在身边就浮现的动画。"
    ],
    "answers": [
      [
        "同居人是猫",
        [
          "同居猫"
        ],
        "doukyonin"
      ],
      [
        "夏目友人帐",
        [
          "猫咪老师"
        ],
        "natsume"
      ],
      [
        "她和她的猫",
        [
          "She and Her Cat"
        ],
        "she-cat"
      ],
      [
        "玉子市场",
        [
          "Tamako Market"
        ],
        "tamako"
      ],
      [
        "小林家的龙女仆",
        [
          "龙女仆"
        ],
        "maid-dragon"
      ],
      [
        "白熊咖啡厅",
        [
          "白熊咖啡"
        ],
        "polar-bear"
      ]
    ]
  },
  {
    "tag": "newspaper",
    "prompts": [
      "写出 3 部新闻、报道或媒体信息牵出事件的动画。",
      "列举 3 部角色通过报纸、电视或网络得知关键消息的动画。",
      "先写 3 部一想到报道画面就浮现的动画。"
    ],
    "answers": [
      [
        "东之伊甸",
        [
          "Eden of the East"
        ],
        "eden"
      ],
      [
        "奇巧计程车",
        [
          "ODDTAXI"
        ],
        "odd-taxi"
      ],
      [
        "攻壳机动队",
        [
          "攻壳"
        ],
        "ghost-shell"
      ],
      [
        "PSYCHO-PASS",
        [
          "心理测量者"
        ],
        "psycho-pass"
      ],
      [
        "死亡笔记",
        [
          "Death Note"
        ],
        "death-note"
      ],
      [
        "UN-GO",
        [
          "因果日记"
        ],
        "un-go"
      ]
    ]
  },
  {
    "tag": "bath",
    "prompts": [
      "列举 3 部温泉、澡堂或旅馆洗浴空间让你记住的动画。",
      "写出 3 部热气、水声或旅馆走廊很有气氛的动画。",
      "先写 3 部一想到温泉夜晚就浮现的动画。"
    ],
    "answers": [
      [
        "花开伊吕波",
        [
          "花开物语"
        ],
        "hanasaku"
      ],
      [
        "有顶天家族",
        [
          "有顶天"
        ],
        "uchoten"
      ],
      [
        "摇曳露营",
        [
          "露营"
        ],
        "yuru-camp"
      ],
      [
        "元气囝仔",
        [
          "Barakamon"
        ],
        "barakamon"
      ],
      [
        "银魂",
        [
          "Gintama"
        ],
        "gintama"
      ],
      [
        "夏目友人帐",
        [
          "夏目"
        ],
        "natsume"
      ]
    ]
  },
  {
    "tag": "elevator",
    "prompts": [
      "写出 3 部电梯、密闭走廊或高层建筑空间让你记住的动画。",
      "列举 3 部现代建筑里的安静压迫感很明显的动画。",
      "先写 3 部一想到电梯门开合就浮现的动画。"
    ],
    "answers": [
      [
        "攻壳机动队",
        [
          "攻壳"
        ],
        "ghost-shell"
      ],
      [
        "PSYCHO-PASS",
        [
          "心理测量者"
        ],
        "psycho-pass"
      ],
      [
        "死亡游行",
        [
          "Death Parade"
        ],
        "death-parade"
      ],
      [
        "妄想代理人",
        [
          "Paranoia Agent"
        ],
        "paranoia-agent"
      ],
      [
        "东京残响",
        [
          "恐怖残响"
        ],
        "terror-resonance"
      ],
      [
        "刻刻",
        [
          "Kokkoku"
        ],
        "kokkoku"
      ]
    ]
  },
  {
    "tag": "game",
    "prompts": [
      "列举 3 部棋盘、卡牌或桌面游戏画面让你记住的动画。",
      "写出 3 部胜负不是打斗、而是在桌上展开的动画。",
      "先写 3 部一想到棋子或牌面就浮现的动画。"
    ],
    "answers": [
          [
                "游戏人生",
                [
                      "No Game No Life"
                ],
                "ngnl"
          ],
          [
                "三月的狮子",
                [
                      "3月的狮子"
                ],
                "march-lion"
          ],
          [
                "花牌情缘",
                [
                      "歌牌情缘"
                ],
                "chihayafuru"
          ],
          [
                "棋魂",
                [
                      "Hikaru no Go"
                ],
                "hikaru"
          ],
          [
                "游戏王",
                [
                      "Yu-Gi-Oh!"
                ],
                "yugioh"
          ],
          [
                "狂赌之渊",
                [
                      "狂赌"
                ],
                "kakegurui"
          ]
    ]
  },
  {
    "tag": "letterbox",
    "prompts": [
      "写出 3 部邮箱、邮递或投递动作让你记住的动画。",
      "列举 3 部等待一封信或一段消息很有情绪的动画。",
      "先写 3 部一想到邮筒和信封就浮现的动画。"
    ],
    "answers": [
          [
                "紫罗兰永恒花园",
                [
                      "紫罗兰"
                ],
                "violet"
          ],
          [
                "信蜂",
                [
                      "Tegami Bachi"
                ],
                "tegami-bachi"
          ],
          [
                "魔女宅急便",
                [
                      "Kiki's Delivery Service"
                ],
                "kiki"
          ],
          [
                "秒速5厘米",
                [
                      "秒速五厘米"
                ],
                "5cm"
          ],
          [
                "文学少女",
                [
                      "Bungaku Shoujo"
                ],
                "bungaku"
          ],
          [
                "玉响",
                [
                      "たまゆら"
                ],
                "tamayura"
          ]
    ]
  },
  {
    "tag": "roadTrip",
    "prompts": [
      "列举 3 部远行、坐车或一路移动让你记住的动画。",
      "写出 3 部旅行途中比目的地更重要的动画。",
      "先写 3 部一想到路上风景就浮现的动画。"
    ],
    "answers": [
      [
        "比宇宙更远的地方",
        [
          "宇宙更远"
        ],
        "yorimoi"
      ],
      [
        "摇曳露营",
        [
          "露营"
        ],
        "yuru-camp"
      ],
      [
        "奇巧计程车",
        [
          "ODDTAXI"
        ],
        "odd-taxi"
      ],
      [
        "少女终末旅行",
        [
          "少女终末"
        ],
        "girls-last-tour"
      ],
      [
        "悠哉日常大王",
        [
          "喵帕斯"
        ],
        "non-non"
      ],
      [
        "放学后海堤日记",
        [
          "海堤日记"
        ],
        "teibou"
      ]
    ]
  },
  {
    "tag": "dance",
    "prompts": [
      "写出 3 部舞蹈、排练动作或群体走位让你记住的动画。",
      "列举 3 部角色身体动作比台词更抢眼的动画。",
      "先写 3 部一想到舞步和节奏就浮现的动画。"
    ],
    "answers": [
      [
        "舞动青春",
        [
          "Ballroom e Youkoso"
        ],
        "ballroom"
      ],
      [
        "偶像大师",
        [
          "IM@S"
        ],
        "idolmaster"
      ],
      [
        "Love Live!",
        [
          "LL"
        ],
        "lovelive"
      ],
      [
        "佐贺偶像是传奇",
        [
          "佐贺偶像"
        ],
        "zombieland"
      ],
      [
        "Wake Up, Girls!",
        [
          "WUG"
        ],
        "wug"
      ],
      [
        "光之美少女",
        [
          "Precure"
        ],
        "precure"
      ]
    ]
  },
  {
    "tag": "workDesk",
    "prompts": [
      "列举 3 部办公桌、工位或制作现场让你记住的动画。",
      "写出 3 部工作细节比恋爱或战斗更有存在感的动画。",
      "先写 3 部一想到电脑桌和截稿就浮现的动画。"
    ],
    "answers": [
      [
        "白箱",
        [
          "SHIROBAKO"
        ],
        "shirobako"
      ],
      [
        "NEW GAME!",
        [
          "newgame"
        ],
        "new-game"
      ],
      [
        "樱花任务",
        [
          "Sakura Quest"
        ],
        "sakura-quest"
      ],
      [
        "舟を編む",
        [
          "编舟记"
        ],
        "fune-amu"
      ],
      [
        "爆漫王。",
        [
          "食梦者"
        ],
        "bakuman"
      ],
      [
        "动画同好会",
        [
          "Anime-Gataris"
        ],
        "anime-gataris"
      ]
    ]
  },
  {
    "tag": "sunset",
    "prompts": [
      "写出 3 部夕阳、放学路或傍晚天空让你记住的动画。",
      "列举 3 部黄昏画面和角色情绪贴得很近的动画。",
      "先写 3 部一想到橘色天空就浮现的动画。"
    ],
    "answers": [
      [
        "秒速5厘米",
        [
          "秒速五厘米"
        ],
        "5cm"
      ],
      [
        "声之形",
        [
          "电影声之形"
        ],
        "koe"
      ],
      [
        "月色真美",
        [
          "月色"
        ],
        "tsuki"
      ],
      [
        "来自风平浪静的明天",
        [
          "风平浪静"
        ],
        "nagi-asu"
      ],
      [
        "夏目友人帐",
        [
          "夏目"
        ],
        "natsume"
      ],
      [
        "比宇宙更远的地方",
        [
          "宇宙更远"
        ],
        "yorimoi"
      ]
    ]
  }
];

const concreteFillTopics = concreteFillMotifs.flatMap((motif) =>
  motif.prompts.map((prompt, promptIndex) => ({
    tag: motif.tag + "-" + String(promptIndex + 1),
    prompt,
    answers: motif.answers,
    difficulty: motif.difficulty,
  })),
);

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

function answer(id: string, text: string, aliases: readonly string[], group: string, subjectId?: string, characterId?: string): QuestionAnswer {
  return { id, text, aliases: [...aliases], answerGroup: group, subjectId, characterId };
}

const scoreFillPools: Array<{
  id: string;
  prompt: string;
  requiredCount: number;
  answers: Array<{ id: string; text: string; aliases: string[]; score: number }>;
}> = [
  {
    id: "score-over-82",
    prompt: "说出 4 部 Bangumi 评分大致高于 8.2 的动画，尽量写你能明确对应到条目的中文名或常见简称。",
    requiredCount: 4,
    answers: [
      { id: "steins-gate", text: "命运石之门", aliases: ["石头门", "Steins;Gate"], score: 8.7 },
      { id: "mushishi", text: "虫师", aliases: ["Mushishi"], score: 8.5 },
      { id: "ping-pong", text: "乒乓", aliases: ["Ping Pong The Animation"], score: 8.5 },
      { id: "fullmetal", text: "钢之炼金术师", aliases: ["钢炼", "Fullmetal Alchemist"], score: 8.4 },
      { id: "march-lion", text: "三月的狮子", aliases: ["3月的狮子"], score: 8.4 },
      { id: "shirobako", text: "白箱", aliases: ["SHIROBAKO"], score: 8.3 },
    ],
  },
  {
    id: "score-80-to-82",
    prompt: "说出 4 部 Bangumi 评分大致在 8.0 到 8.2 区间的动画。",
    requiredCount: 4,
    answers: [
      { id: "hibike", text: "吹响吧！上低音号", aliases: ["京吹", "吹响吧上低音号", "上低音号"], score: 8.1 },
      { id: "odd-taxi", text: "奇巧计程车", aliases: ["ODDTAXI", "Odd Taxi"], score: 8.1 },
      { id: "evangelion", text: "新世纪福音战士", aliases: ["EVA", "Evangelion"], score: 8.1 },
      { id: "natsume", text: "夏目友人帐", aliases: ["夏目"], score: 8.2 },
      { id: "bocchi", text: "孤独摇滚！", aliases: ["孤独摇滚", "波奇", "Bocchi the Rock"], score: 8.2 },
      { id: "madoka", text: "魔法少女小圆", aliases: ["小圆", "魔圆"], score: 8.0 },
      { id: "code-geass", text: "反叛的鲁路修", aliases: ["鲁路修", "Code Geass"], score: 8.0 },
    ],
  },
  {
    id: "score-high-normal-world",
    prompt: "说出 3 部 Bangumi 评分较高、但主舞台基本不是异世界战斗规则的动画。",
    requiredCount: 3,
    answers: [
      { id: "ping-pong", text: "乒乓", aliases: ["Ping Pong The Animation"], score: 8.5 },
      { id: "shirobako", text: "白箱", aliases: ["SHIROBAKO"], score: 8.3 },
      { id: "hibike", text: "吹响吧！上低音号", aliases: ["京吹", "上低音号"], score: 8.1 },
      { id: "odd-taxi", text: "奇巧计程车", aliases: ["ODDTAXI"], score: 8.1 },
      { id: "march-lion", text: "三月的狮子", aliases: ["3月的狮子"], score: 8.4 },
      { id: "chihayafuru", text: "花牌情缘", aliases: ["歌牌情缘"], score: 8.0 },
    ],
  },
  {
    id: "score-high-supernatural",
    prompt: "说出 5 部 Bangumi 评分不低、同时世界观明显带超自然或科幻异常规则的动画。",
    requiredCount: 5,
    answers: [
      { id: "steins-gate", text: "命运石之门", aliases: ["石头门", "Steins;Gate"], score: 8.7 },
      { id: "mushishi", text: "虫师", aliases: ["Mushishi"], score: 8.5 },
      { id: "fullmetal", text: "钢之炼金术师", aliases: ["钢炼"], score: 8.4 },
      { id: "evangelion", text: "新世纪福音战士", aliases: ["EVA"], score: 8.1 },
      { id: "madoka", text: "魔法少女小圆", aliases: ["小圆", "魔圆"], score: 8.0 },
      { id: "code-geass", text: "反叛的鲁路修", aliases: ["鲁路修"], score: 8.0 },
      { id: "kara-no-kyoukai", text: "空之境界", aliases: ["空境"], score: 7.9 },
    ],
  },
  {
    id: "score-over-75-battle",
    prompt: "说出 4 部 Bangumi 评分大致高于 7.5、并且战斗或冲突规则很核心的动画。",
    requiredCount: 4,
    answers: [
      { id: "fullmetal", text: "钢之炼金术师", aliases: ["钢炼"], score: 8.4 },
      { id: "fate-zero", text: "Fate/Zero", aliases: ["命运零点"], score: 8.0 },
      { id: "kara-no-kyoukai", text: "空之境界", aliases: ["空境"], score: 7.9 },
      { id: "railgun", text: "某科学的超电磁炮", aliases: ["超炮", "Railgun"], score: 7.7 },
      { id: "one-piece", text: "海贼王", aliases: ["航海王", "One Piece"], score: 7.6 },
      { id: "made-abyss", text: "来自深渊", aliases: ["Made in Abyss"], score: 7.6 },
    ],
  },
  {
    id: "score-around-76-78",
    prompt: "说出 5 部 Bangumi 评分大致落在 7.6 到 7.8 左右的动画。",
    requiredCount: 5,
    answers: [
      { id: "k-on", text: "轻音少女", aliases: ["K-ON", "轻音"], score: 7.8 },
      { id: "haruhi", text: "凉宫春日的忧郁", aliases: ["凉宫春日", "Haruhi"], score: 7.8 },
      { id: "lain", text: "玲音", aliases: ["Serial Experiments Lain"], score: 7.8 },
      { id: "land-lustrous", text: "宝石之国", aliases: ["Land of the Lustrous"], score: 7.8 },
      { id: "barakamon", text: "元气囝仔", aliases: ["Barakamon"], score: 7.7 },
      { id: "kaiba", text: "海马", aliases: ["Kaiba"], score: 7.7 },
      { id: "railgun", text: "某科学的超电磁炮", aliases: ["超炮"], score: 7.7 },
      { id: "beck", text: "BECK", aliases: ["摇滚新乐团"], score: 7.6 },
    ],
  },
  {
    id: "score-music-75",
    prompt: "说出 3 部 Bangumi 评分大致在 7.5 以上、音乐或演出活动占比很高的动画。",
    requiredCount: 3,
    answers: [
      { id: "hibike", text: "吹响吧！上低音号", aliases: ["京吹", "上低音号"], score: 8.1 },
      { id: "bocchi", text: "孤独摇滚！", aliases: ["孤独摇滚", "波奇"], score: 8.2 },
      { id: "k-on", text: "轻音少女", aliases: ["K-ON", "轻音"], score: 7.8 },
      { id: "nana", text: "NANA", aliases: ["娜娜"], score: 8.0 },
      { id: "beck", text: "BECK", aliases: ["摇滚新乐团"], score: 7.6 },
      { id: "nodame", text: "交响情人梦", aliases: ["Nodame Cantabile"], score: 7.9 },
    ],
  },
  {
    id: "score-below-70-known",
    prompt: "说出 4 部知名度不低、但 Bangumi 评分大致低于 7.0 的动画或漫画改动画条目。",
    requiredCount: 4,
    answers: [
      { id: "demon-slayer", text: "鬼灭之刃", aliases: ["鬼灭", "Kimetsu no Yaiba"], score: 6.9 },
      { id: "shugo-chara", text: "守护甜心", aliases: ["守甜"], score: 6.8 },
      { id: "baka-test", text: "笨蛋测验召唤兽", aliases: ["笨测"], score: 6.7 },
      { id: "gokusen", text: "极道鲜师", aliases: ["Gokusen"], score: 6.6 },
      { id: "liar-game", text: "欺诈游戏", aliases: ["诈骗游戏", "Liar Game"], score: 6.1 },
      { id: "kampfer", text: "肯普法", aliases: ["Kampfer"], score: 5.5 },
    ],
  },
  {
    id: "score-high-mystery-weird",
    prompt: "说出 3 部 Bangumi 评分不低、气质偏悬疑、怪谈、梦境或意识流的动画。",
    requiredCount: 3,
    answers: [
      { id: "odd-taxi", text: "奇巧计程车", aliases: ["ODDTAXI"], score: 8.1 },
      { id: "mononoke", text: "物怪", aliases: ["Mononoke"], score: 8.0 },
      { id: "lain", text: "玲音", aliases: ["Serial Experiments Lain"], score: 7.8 },
      { id: "kaiba", text: "海马", aliases: ["Kaiba"], score: 7.7 },
      { id: "xxxholic", text: "xxxHOLiC", aliases: ["四月一日灵异事件簿"], score: 7.6 },
      { id: "sonny-boy", text: "Sonny Boy", aliases: ["漂流少年"], score: 7.3 },
    ],
  },
  {
    id: "score-sports-real",
    prompt: "说出 3 部 Bangumi 评分较高、但胜负核心接近现实运动或竞技的动画。",
    requiredCount: 3,
    answers: [
      { id: "ping-pong", text: "乒乓", aliases: ["Ping Pong The Animation"], score: 8.5 },
      { id: "chihayafuru", text: "花牌情缘", aliases: ["歌牌情缘"], score: 8.0 },
      { id: "march-lion", text: "三月的狮子", aliases: ["3月的狮子"], score: 8.4 },
    ],
  },
  {
    id: "score-high-fantasy-quiet",
    prompt: "说出 4 部 Bangumi 评分不低、但不是传统热血打斗节奏的幻想或超自然动画。",
    requiredCount: 4,
    answers: [
      { id: "mushishi", text: "虫师", aliases: ["Mushishi"], score: 8.5 },
      { id: "natsume", text: "夏目友人帐", aliases: ["夏目"], score: 8.2 },
      { id: "spice-wolf", text: "狼与香辛料", aliases: ["狼辛"], score: 7.6 },
      { id: "xxxholic", text: "xxxHOLiC", aliases: ["四月一日灵异事件簿"], score: 7.6 },
      { id: "land-lustrous", text: "宝石之国", aliases: ["宝石国"], score: 7.8 },
      { id: "made-abyss", text: "来自深渊", aliases: ["Made in Abyss"], score: 7.6 },
    ],
  },
  {
    id: "score-over-78-short",
    prompt: "随手写出 5 部你认为 Bangumi 评分超过 7.8 的动画，答案库按本地种子评分判定。",
    requiredCount: 5,
    answers: [
      { id: "steins-gate", text: "命运石之门", aliases: ["石头门"], score: 8.7 },
      { id: "mushishi", text: "虫师", aliases: ["Mushishi"], score: 8.5 },
      { id: "ping-pong", text: "乒乓", aliases: ["Ping Pong The Animation"], score: 8.5 },
      { id: "fullmetal", text: "钢之炼金术师", aliases: ["钢炼"], score: 8.4 },
      { id: "shirobako", text: "白箱", aliases: ["SHIROBAKO"], score: 8.3 },
      { id: "bocchi", text: "孤独摇滚！", aliases: ["孤独摇滚", "波奇"], score: 8.2 },
      { id: "hibike", text: "吹响吧！上低音号", aliases: ["京吹", "上低音号"], score: 8.1 },
    ],
  },
  {
    id: "score-above-70-entry",
    prompt: "说出 4 部 Bangumi 评分大致高于 7.0、但不一定是大众排行榜最前排的动画。",
    requiredCount: 4,
    answers: [
      { id: "sonny-boy", text: "Sonny Boy", aliases: ["漂流少年"], score: 7.3 },
      { id: "inuyasha", text: "犬夜叉", aliases: ["Inuyasha"], score: 7.2 },
      { id: "bleach", text: "死神", aliases: ["BLEACH"], score: 7.2 },
      { id: "jjk", text: "咒术回战", aliases: ["咒回"], score: 7.0 },
      { id: "working", text: "迷糊餐厅", aliases: ["WORKING!!"], score: 7.0 },
      { id: "sailor-moon", text: "美少女战士", aliases: ["水手月亮"], score: 7.0 },
    ],
  },
  {
    id: "score-mixed-threshold",
    prompt: "说出 3 部本地题库里 Bangumi 评分大致高于 7.5、且视觉风格很容易被记住的动画。",
    requiredCount: 3,
    answers: [
      { id: "mononoke", text: "物怪", aliases: ["Mononoke"], score: 8.0 },
      { id: "ping-pong", text: "乒乓", aliases: ["Ping Pong The Animation"], score: 8.5 },
      { id: "land-lustrous", text: "宝石之国", aliases: ["宝石国"], score: 7.8 },
      { id: "lain", text: "玲音", aliases: ["Serial Experiments Lain"], score: 7.8 },
      { id: "kaiba", text: "海马", aliases: ["Kaiba"], score: 7.7 },
      { id: "madoka", text: "魔法少女小圆", aliases: ["小圆", "魔圆"], score: 8.0 },
    ],
  },
];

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
  const concreteQuestions: Question[] = concreteFillTopics.map((topic, index) => {
    const answerOffset = index % topic.answers.length;
    const rotatedAnswers = [...topic.answers.slice(answerOffset), ...topic.answers.slice(0, answerOffset)];
    const requiredCount = 3 + (index % 3);

    return {
      id: "fill-" + String(index + 1).padStart(3, "0") + "-" + topic.tag,
      type: "fill",
      prompt: topic.prompt,
      difficulty: topic.difficulty ?? (index % 11 === 0 ? "easy" : index % 7 === 0 ? "hard" : "normal"),
      tags: ["question-bank-design", "concrete-memory", topic.tag],
      enabled: true,
      points: 1,
      requiredCount,
      source: "question-bank-design",
      answers: rotatedAnswers.map(([text, aliases, answerGroup], answerIndex) =>
        answer("ans-" + topic.tag + "-" + answerIndex, text, aliases, answerGroup, answerGroup),
      ),
      choices: [],
    };
  });

  const scoreQuestions: Question[] = scoreFillPools.map((topic, index) => ({
    id: `fill-score-${String(index + 1).padStart(2, "0")}-${topic.id}`,
    type: "fill",
    prompt: topic.prompt,
    difficulty: index % 5 === 0 ? "easy" : index % 4 === 0 ? "hard" : "normal",
    tags: ["question-bank-design", "bangumi-score", topic.id],
    enabled: true,
    points: 1,
    requiredCount: topic.requiredCount,
    source: "bangumi-score-direction",
    answers: topic.answers.map((item, answerIndex) =>
      answer(`ans-score-${topic.id}-${answerIndex}`, item.text, item.aliases, item.id, item.id),
    ),
    choices: [],
  }));

  return [...scoreQuestions, ...concreteQuestions];
}

function imageKindFromUrl(url: string) {
  return url.includes("/crt/") ? ("character" as const) : ("cover" as const);
}

function choice(id: string, imageUrl: string, imageKind: "character" | "screenshot" | "crop" | "cover", isCorrect: boolean, label?: string, subjectId?: string, characterId?: string) {
  return { id, imageUrl, imageKind, label, isCorrect, subjectId, characterId };
}

type ChoiceImageSeed = {
  id: string;
  label: string;
  image: string;
};

type ChoiceMotif = {
  tag: string;
  prompts: string[];
  correctIds: string[];
};

const choiceMotifs: ChoiceMotif[] = [
  {
    tag: "water",
    prompts: [
      "只看图中人物、服装和画面气息，选出两个最容易让你想到海边、水面或潮湿空气的选项。",
      "从 8 张图里选出两个更像和水域、海风、港口或潜水活动有关的选项。",
      "不看名字，只凭画面印象，选出两个更有蓝色水面、海岸或水边生活感的选项。",
    ],
    correctIds: ["img-one-piece", "img-nagi-asu", "img-amanchu", "img-grand-blue", "img-children-sea", "img-kuragehime", "img-aria"],
  },
  {
    tag: "journey",
    prompts: [
      "选出两个更像在路上、远行、漂泊或不断移动中的选项。",
      "从 8 张图里找出两个更有旅行、边走边看世界或离开日常据点气息的选项。",
      "只看画面气质，选出两个更容易让你想到旅途、车站、荒野或远方的选项。",
    ],
    correctIds: ["img-girls-last-tour", "img-kino", "img-aria", "img-yuru-camp", "img-one-piece", "img-mushishi", "img-spirited-away"],
  },
  {
    tag: "supernatural",
    prompts: [
      "只看画面里的非日常气息，选出两个更像存在怪异、术式、诅咒或超常力量的选项。",
      "从 8 张图里选出两个更不像普通现实，而像有异能、魔法或怪物规则的选项。",
      "根据人物造型和画面氛围，选出两个更接近奇幻、怪异或超自然事件中心的选项。",
    ],
    correctIds: ["img-made-abyss", "img-land-lustrous", "img-naruto", "img-demon-slayer", "img-fullmetal", "img-railgun", "img-madoka", "img-natsume", "img-mononoke", "img-xxxholic", "img-dorohedoro"],
  },
  {
    tag: "mecha-sf",
    prompts: [
      "选出两个更容易让你想到机体、近未来都市、实验设施或科幻感的选项。",
      "从 8 张图里找出两个更有机械、赛博、太空或未来战争气息的选项。",
      "只凭画面气质，选出两个更像科幻设定而不是普通日常的选项。",
    ],
    correctIds: ["img-lain", "img-texhnolyze", "img-evangelion", "img-gundam-0079", "img-code-geass", "img-patlabor", "img-macross", "img-kaiba", "img-sonny-boy"],
  },
  {
    tag: "performance",
    prompts: [
      "选出两个更容易让你想到舞台、演出、排练或用身体表现情绪的选项。",
      "从 8 张图里找出两个更像围绕表演、镜头、舞台或观众视线展开的选项。",
      "只看人物姿态和画面张力，选出两个更有登台、演出或展示感的选项。",
    ],
    correctIds: ["img-k-on", "img-bocchi", "img-girls-band-cry", "img-beck", "img-kids-slope", "img-hibike", "img-macross", "img-perfect-blue", "img-akiba-maid"],
  },
  {
    tag: "work",
    prompts: [
      "选出两个更像和工作现场、制作流程、服务业或职业压力有关的选项。",
      "从 8 张图里找出两个更有工位、后台、店铺或成年人工作气息的选项。",
      "只看画面氛围，选出两个更像角色正在被工作、委托或现场事务推着走的选项。",
    ],
    correctIds: ["img-shirobako", "img-odd-taxi", "img-akiba-maid", "img-eizouken", "img-perfect-blue", "img-paprika", "img-patlabor"],
  },
  {
    tag: "surreal",
    prompts: [
      "选出两个画面气质更古怪、更像梦境、幻觉或现实边界被扭曲的选项。",
      "从 8 张图里找出两个更不稳定、更有实验感或意识流味道的选项。",
      "只看色彩和构图气质，选出两个更像现实规则随时会变形的选项。",
    ],
    correctIds: ["img-paprika", "img-kaiba", "img-sonny-boy", "img-tatami", "img-mononoke", "img-dorohedoro", "img-perfect-blue", "img-lain"],
  },
  {
    tag: "traditional",
    prompts: [
      "选出两个更容易让你想到旧街、神怪传闻、传统空间或古风生活气息的选项。",
      "从 8 张图里找出两个更有民俗、老房子、手艺或非现代都市感的选项。",
      "只看画面气质，选出两个更接近传统场所、乡土记忆或古典怪谈的选项。",
    ],
    correctIds: ["img-natsume", "img-mushishi", "img-mononoke", "img-rakugo", "img-spirited-away", "img-xxxholic", "img-barakamon"],
  },
  {
    tag: "school-club",
    prompts: [
      "选出两个更像围绕学校、社团、放学后关系或同伴活动展开的选项。",
      "从 8 张图里找出两个更有教室、部室、练习或青春群像气息的选项。",
      "只看人物年龄感和场景气质，选出两个更像校园或社团故事的选项。",
    ],
    correctIds: ["img-k-on", "img-bocchi", "img-hibike", "img-ping-pong", "img-eizouken", "img-march-lion", "img-non-non-biyori", "img-yuru-camp"],
  },
  {
    tag: "battle",
    prompts: [
      "选出两个更像会出现正面对抗、战斗队伍或高风险冲突的选项。",
      "从 8 张图里找出两个更有战斗、追逐、敌我阵营或危险任务气息的选项。",
      "只凭人物造型和画面张力，选出两个更不像平稳日常、而像冲突现场的选项。",
    ],
    correctIds: ["img-naruto", "img-demon-slayer", "img-fullmetal", "img-railgun", "img-code-geass", "img-gurren-lagann", "img-gundam-0079", "img-evangelion", "img-dorohedoro"],
  },
];

function uniqueChoiceImages() {
  const images = new Map<string, ChoiceImageSeed>();
  for (const legacy of legacyImageChoices) {
    for (const item of legacy.choices) {
      if (!images.has(item.id)) {
        images.set(item.id, { id: item.id, label: item.label, image: item.image });
      }
    }
  }
  return [...images.values()];
}

function rotateItems<T>(items: T[], offset: number) {
  const normalized = offset % items.length;
  return [...items.slice(normalized), ...items.slice(0, normalized)];
}

const cleanChoicePrompts: Record<string, string[]> = {
  water: [
    "特征：画面带有水面、海岸或潮湿空气感。",
    "特征：图像指向水域生活、海风或潜水活动。",
    "特征：视觉印象里有蓝色水面、海岸或水边空间。",
  ],
  journey: [
    "特征：画面带有远行、车站、荒野或路上感。",
    "特征：图像呈现离开日常据点、边走边看世界的气息。",
    "特征：画面气质指向旅途或漂泊状态。",
  ],
  supernatural: [
    "特征：画面带有怪异、术式、诅咒、魔法或超常力量规则。",
    "特征：不像普通现实，明显存在异能或怪物规则。",
    "特征：造型和氛围处在奇幻或超自然事件中心。",
  ],
  "mecha-sf": [
    "特征：画面带有机体、近未来都市、实验设施或科幻质感。",
    "特征：图像呈现机械、太空、未来战争或技术失控气息。",
    "特征：画面质感属于科幻设定，而不是普通日常。",
  ],
  performance: [
    "特征：画面带有舞台、演出、排练或身体表演张力。",
    "特征：图像围绕表演、镜头、舞台或观众视线展开。",
    "特征：人物姿态和画面张力具有登台或展示感。",
  ],
  work: [
    "特征：画面指向工作现场、制作流程、服务业或职业压力。",
    "特征：图像带有工位、后台、店铺或成年人工作气息。",
    "特征：画面氛围像被工作、委托或现场事务推动。",
  ],
  surreal: [
    "特征：画面带有梦境、幻觉或现实边界被扭曲的气质。",
    "特征：图像呈现不稳定、实验感或意识流味道。",
    "特征：色彩和构图像现实规则随时会变形。",
  ],
  traditional: [
    "特征：画面带有旧街、神怪传闻、传统空间或古风生活气息。",
    "特征：图像呈现民俗、老房子、手艺或非现代都市感。",
    "特征：画面气质接近传统场所、乡土记忆或古典怪谈。",
  ],
  "school-club": [
    "特征：画面围绕学校、社团、放学后关系或同伴活动展开。",
    "特征：图像带有教室、部室、练习或青春群像气息。",
    "特征：年龄感和场景气质像校园或社团故事。",
  ],
  battle: [
    "特征：画面像会出现正面对抗、战斗队伍或高风险冲突。",
    "特征：图像带有战斗、追逐、敌我阵营或危险任务气息。",
    "特征：人物造型和画面张力不像平稳日常，而像冲突现场。",
  ],
};

const scoreChoiceDirections = [
  { id: "over-82-quiet", prompt: "条件：Bangumi 评分大致高于 8.2，且画面气质更安静留白。", correctIds: ["img-mushishi", "img-march-lion"], excludeIds: ["img-ping-pong", "img-fullmetal", "img-shirobako"], requiredCount: 2 },
  { id: "over-80-music", prompt: "条件：Bangumi 评分大致高于 8.0，且和乐器演奏或乐队活动关系最直接。", correctIds: ["img-hibike", "img-bocchi"], excludeIds: ["img-odd-taxi", "img-evangelion"], requiredCount: 2 },
  { id: "over-78-work", prompt: "条件：评分较高，且指向现实职业现场或制作流程。", correctIds: ["img-shirobako"], excludeIds: ["img-ping-pong", "img-hibike"], requiredCount: 1 },
  { id: "over-78-weird", prompt: "条件：评分较高，且带有怪谈式视觉和非现实气质。", correctIds: ["img-mushishi", "img-mononoke"], excludeIds: ["img-lain", "img-kaiba"], requiredCount: 2 },
  { id: "over-75-battle-rule", prompt: "条件：评分大致高于 7.5，且战斗规则与阵营冲突是核心。", correctIds: ["img-fullmetal", "img-code-geass"], excludeIds: ["img-railgun", "img-made-abyss"], requiredCount: 2 },
  { id: "over-75-tech", prompt: "条件：评分大致高于 7.5，且带有技术失控或电子网络不安感。", correctIds: ["img-lain"], excludeIds: ["img-evangelion", "img-kaiba"], requiredCount: 1 },
  { id: "over-75-stage", prompt: "条件：评分大致高于 7.5，且更接近舞台、排练或公开表演。", correctIds: ["img-hibike", "img-bocchi"], excludeIds: ["img-k-on", "img-beck"], requiredCount: 2 },
  { id: "over-75-travel", prompt: "条件：评分不低，且带有独自远行或旅途观察气质。", correctIds: ["img-mushishi", "img-kino"], excludeIds: ["img-aria"], requiredCount: 2 },
  { id: "over-76-healing", prompt: "条件：评分不低，且更接近日常疗愈与人与非人相遇。", correctIds: ["img-natsume"], excludeIds: ["img-mushishi", "img-march-lion", "img-yuru-camp"], requiredCount: 1 },
  { id: "over-76-stylized", prompt: "条件：评分大致高于 7.6，且拥有非常强烈实验性视觉风格。", correctIds: ["img-ping-pong", "img-mononoke"], excludeIds: ["img-land-lustrous", "img-lain", "img-kaiba"], requiredCount: 2 },
  { id: "around-70-shonen", prompt: "条件：本地题库评分约 7.0 到 7.4，且少年战斗辨识度很高。", correctIds: ["img-naruto"], excludeIds: ["img-sonny-boy", "img-demon-slayer"], requiredCount: 1 },
  { id: "below-75-action", prompt: "条件：评分大致不高于 7.5，但动作场面辨识度很强。", correctIds: ["img-demon-slayer"], excludeIds: ["img-naruto", "img-sonny-boy"], requiredCount: 1 },
  { id: "score-water", prompt: "条件：评分不低，且有水边城镇或海边生活意象。", correctIds: ["img-aria", "img-nagi-asu"], excludeIds: ["img-amanchu"], requiredCount: 2 },
  { id: "score-cult", prompt: "条件：评分不低，且更偏小众作者性和阴郁科幻审美。", correctIds: ["img-texhnolyze", "img-lain"], excludeIds: ["img-kaiba", "img-tatami"], requiredCount: 2 },
];

function promptForChoice(motif: ChoiceMotif, index: number, requiredCount: number) {
  const prompts = cleanChoicePrompts[motif.tag] ?? motif.prompts;
  const base = prompts[Math.floor(index / choiceMotifs.length) % prompts.length];
  const focusNotes =
    requiredCount === 1
      ? ["人物造型", "背景空间", "色彩氛围", "动作姿态"]
      : ["共同的人物造型", "共同的背景空间", "共同的色彩氛围", "共同的动作姿态"];
  const focus = focusNotes[Math.floor(index / (choiceMotifs.length * prompts.length)) % focusNotes.length];
  const action = requiredCount === 1 ? "请选择最符合的 1 个。" : "请选择共同符合的 2 个。";
  return `${base} ${action}线索侧重：${focus}。`;
}

function makeChoiceQuestions(): Question[] {
  const imagePool = uniqueChoiceImages();
  const motifQuestions: Question[] = Array.from({ length: 120 }, (_, index) => {
    const motif = choiceMotifs[index % choiceMotifs.length];
    const requiredCount = 1 + (index % 2);
    const prompt = promptForChoice(motif, index, requiredCount);
    const correctItems = rotateItems(
      motif.correctIds.map((id) => imagePool.find((item) => item.id === id)).filter((item): item is ChoiceImageSeed => Boolean(item)),
      Math.floor(index / choiceMotifs.length),
    ).slice(0, requiredCount);
    const correctIds = new Set(correctItems.map((item) => item.id));
    const distractors = rotateItems(
      imagePool.filter((item) => !correctIds.has(item.id) && !motif.correctIds.includes(item.id)),
      index * 3,
    ).slice(0, 8 - correctItems.length);
    const options = rotateItems([...correctItems, ...distractors], index);
    return {
      id: `choice-motif-${String(index + 1).padStart(3, "0")}-${motif.tag}`,
      type: "choice",
      prompt,
      difficulty: index % 5 === 0 ? "easy" : index % 3 === 0 ? "hard" : "normal",
      tags: ["new-choice", "visual-motif", motif.tag],
      enabled: true,
      points: requiredCount * 2,
      requiredCount,
      source: "visual-motif-bank",
      answers: [],
      choices: options.map((item) =>
        choice(`choice-motif-${String(index + 1).padStart(3, "0")}-${item.id}`, item.image, imageKindFromUrl(item.image), correctIds.has(item.id), item.label),
      ),
    };
  });

  const scoreQuestions: Question[] = scoreChoiceDirections.map((direction, index) => {
    const correctItems = direction.correctIds
      .map((id) => imagePool.find((item) => item.id === id))
      .filter((item): item is ChoiceImageSeed => Boolean(item))
      .slice(0, direction.requiredCount);
    const correctIds = new Set(correctItems.map((item) => item.id));
    const excludedIds = new Set([...(direction.excludeIds ?? []), ...direction.correctIds]);
    const distractors = rotateItems(
      imagePool.filter((item) => !correctIds.has(item.id) && !excludedIds.has(item.id)),
      index * 11,
    ).slice(0, 8 - correctItems.length);
    const options = rotateItems([...correctItems, ...distractors], index + 2);
    return {
      id: `choice-score-${String(index + 1).padStart(2, "0")}-${direction.id}`,
      type: "choice",
      prompt: `${direction.prompt} ${correctItems.length === 1 ? "请选择最符合的 1 个。" : "请选择共同符合的 2 个。"}`,
      difficulty: index % 4 === 0 ? "easy" : index % 3 === 0 ? "hard" : "normal",
      tags: ["new-choice", "bangumi-score", direction.id],
      enabled: true,
      points: correctItems.length * 2,
      requiredCount: correctItems.length,
      source: "bangumi-score-direction",
      answers: [],
      choices: options.map((item) =>
        choice(`choice-score-${String(index + 1).padStart(2, "0")}-${item.id}`, item.image, imageKindFromUrl(item.image), correctIds.has(item.id), item.label),
      ),
    };
  });

  return [...scoreQuestions, ...motifQuestions];
}

function makePixelQuestions(): Question[] {
  const baseQuestions: Question[] = legacyPixelReveals.map((legacy, index) => ({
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

  const extraPrompts = [
    "色块追加挑战：只看逐步露出的构图和配色，猜这部动画。",
    "色块追加挑战：根据被遮挡后的角色轮廓或画面重心，猜这部动画。",
    "色块追加挑战：不依赖文字信息，只凭画面记忆猜作品。",
    "色块追加挑战：从随机露出的局部里判断作品气质。",
    "色块追加挑战：根据颜色、线条和画面密度猜这部动画。",
  ];
  const extraQuestions: Question[] = legacyPixelReveals.slice(0, 45).map((legacy, index) => ({
    id: `pixel-extra-${index + 1}-${legacy.id}`,
    type: "pixel",
    prompt: `${extraPrompts[index % extraPrompts.length]} ${String(index + 1).padStart(2, "0")}`,
    difficulty: index % 6 === 0 ? "hard" : index % 4 === 0 ? "easy" : "normal",
    tags: ["new-pixel", "expanded-pixel-bank"],
    enabled: true,
    points: 4,
    requiredCount: 1,
    maxAttempts: 4,
    source: "expanded-bangumi-media",
    answers: [answer(`pixel-extra-answer-${index}`, legacy.answer, legacy.aliases, legacy.answer)],
    choices: [],
    imageUrl: legacy.image,
  }));

  return [...baseQuestions, ...extraQuestions];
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
  ];
  const uniqueEnabledQuestions = uniqueQuestions(questions).filter((question) => !containsBannedContent(question));
  return { subjects, characters, images, questions: uniqueEnabledQuestions };
}
