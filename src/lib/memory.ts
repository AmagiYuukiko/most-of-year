import {
  criticalQuestions,
  difficult,
  everyday,
  hardQuestions,
  openQuestions,
  mixedQuestions,
} from './angles';
import { Card, Entity, Mood, question } from './annual';

export const stamps = [
  '心头好',
  '想念',
  '宝藏',
  '惊喜',
  '避雷',
  '意难平',
  '日常',
  '珍藏',
  '无',
] as const;
const byMood: Record<Mood, (typeof stamps)[number]> = {
  beloved: '心头好',
  discovery: '惊喜',
  spicy: '避雷',
  bittersweet: '珍藏',
  lifestyle: '日常',
};
export function seal(c: Card) {
  if (c.stamp) return c.stamp;
  if ((c.entityType === 'person' && c.mood === 'spicy') || /崩溃|压抑|疏远|孤独|心酸/.test(c.modifier))
    return '无';
  if (c.mood === 'beloved' && c.modifier === '喜欢') {
    const ink: Partial<Record<Entity, string>> = {
      song: '循环',
      artist: '常听',
      place: '想再去',
      movie_tv: '入戏',
      anime: '追番',
      book: '细读',
      game: '沉迷',
      food: '回味',
      person: '珍藏',
      podcast: '常听',
    };
    return ink[c.entityType] || '心头好';
  }
  if (/意难平|遗憾|失望/.test(c.modifier)) return '意难平';
  if (/宝藏|低估|黑马/.test(c.modifier)) return '宝藏';
  if (/想念|怀念|不舍/.test(c.modifier)) return '想念';
  return byMood[c.mood];
}
// Answer hints and the opening questions for each subject.
const prompts: Record<Entity, [string, string, string, string]> = {
  person: [
    '名字或昵称',
    '你们的关系',
    '想到这个人，最先浮现的是哪件小事？',
    '有哪句话，你一直想当面说？',
  ],
  place: [
    '地方的名字',
    '城市、月份',
    '闭上眼睛，还能听见那里的什么声音？',
    '你拍下的最后一张照片里有什么？',
  ],
  song: ['歌名', '歌手、专辑', '这首歌一响，你又走在了哪条路上？', '如果把它发给一个人，会发给谁？'],
  artist: [
    '歌手或乐队',
    '入坑的第一首歌',
    '是哪一首歌让你开始听整张专辑？',
    '听到哪一句，你认出了自己的生活？',
  ],
  anime: ['作品名', '季度、集数', '有没有一个画面，让你按下暂停看了很久？', '你最想和哪个角色聊聊？'],
  movie_tv: [
    '片名或剧名',
    '导演、上映年份',
    '散场以后，你和谁聊起了哪个镜头？',
    '过了很久，哪句台词还会突然冒出来？',
  ],
  book: [
    '书名',
    '作者、版本',
    '你在哪一页停下来，想起了自己的事？',
    '如果把这本书送人，你想在扉页写什么？',
  ],
  podcast: ['节目名', '主播、单集', '听到哪句话，你倒回去又听了一遍？', '那期节目陪你做完了什么事？'],
  game: ['游戏名', '平台、游戏时长', '哪段经历让你忘了看时间？', '如果还能读一次存档，你想回到哪里？'],
  food: ['菜名或店名', '地址、人均花费', '第一口吃下去，你想起了谁？', '下次还来，你想坐哪张桌子？'],
  product: [
    '物品或体验',
    '日期、价格',
    '哪一次用到它时，你觉得钱花对了？',
    '它改变了你每天的哪个小习惯？',
  ],
  moment: [
    '那一刻发生了什么',
    '时间、地点',
    '如果能把这一刻定格，画面里会有谁？',
    '那天的天气、气味或声音，你还记得哪一个？',
  ],
  quote: [
    '写下那句话',
    '出处、说话的人',
    '这句话在哪一天，刚好接住了你？',
    '明年重读时，你希望自己记得什么？',
  ],
  custom: [
    '写下你的选择',
    '时间或一句介绍',
    '你是怎样遇见这份惊喜的？',
    '想给当时的自己留一句什么话？',
  ],
};
const negativeDetails: [RegExp, string][] = [
  [/最差剧情/, '哪一处转折让你觉得前面的铺垫都白费了？'],
  [/最差.*配乐/, '哪段音乐响起来，你反而出了戏？'],
  [/最差.*(美术|作画|摄影)/, '哪一帧让你忍不住停下来确认自己没看错？'],
  [/过誉/, '大家都在夸的哪一点，你始终没被说服？'],
  [/失望/, '起初有多期待？是什么让你改变了看法？'],
  [/绝不再去|不想再去|想避开/, '在哪一刻，你已经开始想回家了？'],
  [/后悔的一笔消费/, '回到付款的前一分钟，你想对自己说什么？'],
  [/智商税/, '下单前，哪句话最应该提醒自己？'],
  [/崩溃/, '那天，哪件小事成了最后一根稻草？'],
  [/讨厌的角色|讨厌的演员/, '哪一场戏让你最想快进？'],
  [/讨厌的作家/, '哪一段文字让你决定不再读下去？'],
  [/装帧/, '翻开这本书，哪个设计让你读起来不舒服？'],
  [/书摘/, '哪句话让你想在旁边写下自己的看法？'],
  [/压抑/, '哪一段结束后，你想安静地待一会儿？'],
  [/遗憾的结局/, '你原本希望故事停在哪里？'],
];
const details: [RegExp, string][] = [
  [/关键词/, '今年哪一件小事，最能解释这个词？'],
  [/装帧/, '是封面、纸张，还是某一页的排版打动了你？'],
  [/歌词|书摘/, '当时为什么把这几行留了下来？'],
  [/改变认知/, '合上书以后，你对什么有了新的看法？'],
  [/重读/, '你想带着现在的哪个问题再读一遍？'],
  [/配乐/, '只听前几个音，你就能认出哪个场景？'],
  [/最佳剧情|结局/, '哪一次转折，让前面的细节突然有了意义？'],
  [/最佳动作|战斗/, '哪个动作让你忍不住喊出声？'],
  [/美术|作画|摄影/, '如果只能保存一帧，你会选哪一帧？'],
  [/多人/, '那晚一起上线的人说了什么，让你笑到现在？'],
  [/独立游戏/, '哪个小巧思让你想写信给制作人？'],
  [/角色|演员/, '哪一场戏让你记住了这个名字？'],
  [/现场/, '灯光暗下去的那一刻，你身旁是谁？'],
  [/副歌|主题曲/, '哪几个字一响起，你就忍不住跟着唱？'],
  [/深夜/, '那晚是什么让你迟迟不想摘下耳机？'],
  [/治愈/, '那段日子里，它让什么变得容易了一点？'],
  [/想重温/, '要是能忘掉一段记忆重新体验，会选哪一段？'],
  [/意难平/, '如果能改写一次结局，你会怎么写？'],
  [/黑马|惊喜|低估|宝藏/, '它在哪一刻超出了你的预期？'],
];
export function memory(c: Card) {
  let [title, sub, first, second] = prompts[c.entityType];
  const q = question(c);
  if (c.entityType === 'quote' && q.includes('关键词')) {
    title = '用一个词概括这一年';
    sub = '送给谁，或写下日期';
  }
  if (c.entityType === 'person' && /角色|演员|作家/.test(q)) {
    sub = '代表作品';
    second = '如果能见一面，你会问什么？';
  }
  if (c.entityType === 'custom' && c.customEntityLabel)
    title = c.customEntityLabel === '事' ? '发生了什么？' : '写下你的' + c.customEntityLabel;
  if (c.entityType === 'custom' && c.modifier !== '惊喜') first = '哪一个细节让你记到了现在？';
  if (c.entityType === 'movie_tv' && /剧集|下饭/.test(q)) first = '这部剧陪你度过了哪些时光？';

  const hard =
    c.mood === 'spicy' ||
    /讨厌|踩雷|后悔|遗憾|崩溃|失望|最烂|疏远|不想|想跳过|想避开|难吃|鸡肋|过誉|最不值|下头|智商税|最差|想卸载|想弃|不喜欢|压抑|不认同|想快进|读不下去|想退掉/.test(
      q,
    );
  const mixed = /意难平|想哭|心酸|孤独|社死|纠结|不舍|尴尬|深夜|emo/.test(q);
  const subject = /角色|演员/.test(q) ? 'movie_tv' : /作家/.test(q) ? 'book' : c.entityType;
  const detail = (hard ? negativeDetails : details).find(([re]) => re.test(q))?.[1];
  const personal = ['person', 'moment', 'custom', 'quote'].includes(subject);
  const related = hard ? difficult[subject] : everyday[subject];
  const questions = hard
    ? [...related, ...(personal ? hardQuestions : criticalQuestions)]
    : mixed
      ? [...mixedQuestions, ...openQuestions]
      : [first, second, ...related, ...openQuestions];
  if (detail) questions.unshift(detail);
  if (hard && subject === 'person') {
    title = '名字、昵称或代号';
    sub = '关系或相遇的场景';
  }
  if (hard && c.entityType === 'artist') sub = '作品或演出';
  return { title, sub, questions: [...new Set(questions)] };
}
