import type { GameView, PlayerView, SettlementView, ViewTile } from "../game/presentation";
import type { Seat } from "../game/types";
import type { MahjongSkinId } from "../mahjongSkins";
import { translate, type Language, type TranslationKey } from "./index";

const actionLabelKeys: Record<string, TranslationKey> = {
  摸牌: "action.draw",
  翻金: "action.revealGold",
  出牌: "action.discard",
  碰: "action.peng",
  公杠: "action.openKong",
  暗杠: "action.concealedKong",
  补杠: "action.addedKong",
  游金: "action.youJin",
  双游: "action.doubleYou",
  三游: "action.tripleYou",
  胡: "action.hu",
  过: "action.pass",
  下一局: "action.startRound",
  补花: "action.replaceFlower",
};

const speedLabelKeys: Record<string, TranslationKey> = {
  慢: "common.slow",
  中: "common.medium",
  快: "common.fast",
};

const actionCueLabels = {
  en: {
    win: "Win",
    kong: "Kong",
    peng: "Peng",
    discard: "Out",
    flow: "Flow",
    pass: "Pass",
    system: "Info",
  },
  zh: {
    win: "胡",
    kong: "杠",
    peng: "碰",
    discard: "出",
    flow: "流",
    pass: "过",
    system: "系",
  },
} as const;

const seatEnglish: Record<Seat, string> = {
  east: "East",
  south: "South",
  west: "West",
  north: "North",
};

const seatChinese: Record<Seat, string> = {
  east: "东家",
  south: "南家",
  west: "西家",
  north: "北家",
};

const playerNameEnglish: Record<string, string> = {
  你: "You",
  "机器人 A": "Bot A",
  "机器人 B": "Bot B",
  "机器人 C": "Bot C",
};

const roleEnglish: Record<string, string> = {
  庄: "Dealer",
  闲: "Player",
};

const numberEnglish = ["", "1", "2", "3", "4", "5", "6", "7", "8", "9"];
const numberChinese = ["", "一", "二", "三", "四", "五", "六", "七", "八", "九"];

const tileEnglishByLabel: Record<string, string> = {
  东: "East Wind",
  南: "South Wind",
  西: "West Wind",
  北: "North Wind",
  红中: "Red Dragon",
  发财: "Green Dragon",
  白: "White Dragon",
  春: "Spring",
  夏: "Summer",
  秋: "Autumn",
  冬: "Winter",
  梅: "Plum",
  兰: "Orchid",
  竹: "Bamboo",
  菊: "Chrysanthemum",
};

for (let rank = 1; rank <= 9; rank += 1) {
  tileEnglishByLabel[`${numberChinese[rank]}万`] = `${numberEnglish[rank]} Wan`;
  tileEnglishByLabel[`${numberChinese[rank]}筒`] = `${numberEnglish[rank]} Dot`;
  tileEnglishByLabel[`${numberChinese[rank]}条`] = `${numberEnglish[rank]} Bamboo`;
}

const skinTextKeys: Record<MahjongSkinId, { label: TranslationKey; description: TranslationKey }> = {
  "photo-reference": {
    label: "skin.photo-reference.label",
    description: "skin.photo-reference.description",
  },
  "jade-gold": {
    label: "skin.jade-gold.label",
    description: "skin.jade-gold.description",
  },
  "real-blue": {
    label: "skin.real-blue.label",
    description: "skin.real-blue.description",
  },
};

const fixedChineseText: Array<[string, string]> = [
  ["半自磨规则下不能胡别人打出的牌或抢杠胡", "cannot win from another player's discard or rob a Kong under semi-self-draw rules"],
  ["半自磨规则下不能开局抢金胡", "cannot Qiang Jin at opening under semi-self-draw rules"],
  ["双游/三游限制下不能普通自摸", "cannot make a normal self-draw under Double/Triple You restrictions"],
  ["双游/三游限制下不能碰", "cannot Peng under Double/Triple You restrictions"],
  ["三游限制下只能暗杠", "only concealed Kongs are allowed under Triple You restrictions"],
  ["当前不在碰牌响应窗口", "not in the Peng response window"],
  ["当前不在公杠响应窗口", "not in the open Kong response window"],
  ["当前不在胡牌响应窗口", "not in the win response window"],
  ["当前不在响应窗口", "not in the response window"],
  ["当前不能游金", "You Jin is not currently available"],
  ["当前不能胡牌", "winning is not currently available"],
  ["当前不能杠", "Kong is not currently available"],
  ["牌型不成立", "hand pattern is not valid"],
  ["未找到牌", "tile not found"],
  ["当前无可执行动作", "no executable action"],
  ["本局进入快速托管，自动推进至结算", "this hand is now fast-hosted and will advance to settlement"],
  ["完成本局超过保护步数，已暂停", "finish-hand exceeded the safety step limit and paused"],
  ["牌墙为空", "wall is empty"],
  ["本局流局", "this hand is a wall draw"],
  ["庄家连庄", "dealer continues"],
  ["下局坐庄", "is dealer next hand"],
  ["准备开局", "Ready to start"],
  ["开局补花", "Opening flower replacement"],
  ["摸牌后决策", "Decision after draw"],
  ["等待出牌", " waiting to discard"],
  ["等待摸牌", " waiting to draw"],
  ["等待响应", " waiting for response"],
  ["只能过", "can only pass"],
  ["已禁用", "disabled"],
  ["补杠成功", "added Kong succeeds"],
  ["翻到花牌", "revealed a flower"],
  ["继续翻金", "revealing gold again"],
  ["翻金为", "gold is"],
  ["补花", " replaces flower"],
  ["翻金", " reveals gold"],
  ["摸牌", " draws"],
  ["打出", " discards"],
  ["响应", " response"],
  ["过牌失败", "pass failed"],
  ["胡牌失败", "win failed"],
  ["碰牌失败", "Peng failed"],
  ["公杠失败", "open Kong failed"],
  ["暗杠失败", "concealed Kong failed"],
  ["补杠失败", "added Kong failed"],
  ["游金失败", "You Jin failed"],
  ["双游失败", "Double You failed"],
  ["三游失败", "Triple You failed"],
  ["七对自摸", "Seven Pairs self-draw"],
  ["自摸", "self-draw"],
  ["点炮", "discard win"],
  ["抢杠胡", "rob Kong win"],
  ["抢杠", "rob Kong"],
  ["三金倒", "Three Gold"],
  ["抢金", "Qiang Jin"],
  ["单游", "Single You"],
  ["游金", "You Jin"],
  ["双游", "Double You"],
  ["三游", "Triple You"],
  ["自摸收入", "self-draw income"],
  ["花杠", "flower Kong"],
  ["明杠", "open Kong"],
  ["暗杠", "concealed Kong"],
  ["公杠", "open Kong"],
  ["补杠", "added Kong"],
  ["碰", "Peng"],
  ["胡牌", " wins"],
  ["胡", " wins"],
  ["过", " passes"],
  ["计分", "scoring"],
  ["收入", "income"],
  ["支付", "payment"],
  ["全包", "full-cover"],
  ["连带", "shared"],
  ["未结算", "not settled"],
  ["流局", "wall draw"],
  ["开始", "starts"],
  ["坐庄", "is dealer"],
];

function replaceLiteral(text: string, source: string, target: string): string {
  return source ? text.split(source).join(target) : text;
}

export function actionDisplayLabel(label: string, language: Language): string {
  const key = actionLabelKeys[label];
  return key ? translate(language, key) : translateChineseGameText(label, language);
}

export function hostedSpeedDisplayLabel(label: string, language: Language): string {
  const key = speedLabelKeys[label];
  return key ? translate(language, key) : label;
}

export function demoScenarioDisplayLabel(id: string, fallback: string, language: Language): string {
  const key = `scenario.${id}` as TranslationKey;
  return translate(language, key) || fallback;
}

export function skinDisplayText(id: MahjongSkinId, language: Language): { label: string; description: string } {
  const keys = skinTextKeys[id];
  return {
    label: translate(language, keys.label),
    description: translate(language, keys.description),
  };
}

export function seatDisplayLabel(seat: Seat, language: Language): string {
  return language === "zh" ? seatChinese[seat] : seatEnglish[seat];
}

export function tileDisplayLabel(label: string | undefined, language: Language): string {
  if (!label) return translate(language, "hud.noGold");
  if (language === "zh") return label;
  return tileEnglishByLabel[label] ?? label;
}

export function translateChineseGameText(text: string, language: Language): string {
  if (language === "zh") return text;

  let translated = text;
  translated = replaceLiteral(translated, "机器人 A", "Bot A");
  translated = replaceLiteral(translated, "机器人 B", "Bot B");
  translated = replaceLiteral(translated, "机器人 C", "Bot C");
  translated = replaceLiteral(translated, "你", "You");

  (Object.entries(seatChinese) as Array<[Seat, string]>).forEach(([seat, label]) => {
    translated = replaceLiteral(translated, label, seatEnglish[seat]);
  });

  Object.entries(tileEnglishByLabel)
    .sort((a, b) => b[0].length - a[0].length)
    .forEach(([source, target]) => {
      translated = replaceLiteral(translated, source, target);
    });

  fixedChineseText
    .slice()
    .sort((a, b) => b[0].length - a[0].length)
    .forEach(([source, target]) => {
      translated = replaceLiteral(translated, source, target);
    });

  return translated
    .replace(/系统/g, "System")
    .replace(/第 /g, "Hand ")
    .replace(/ 局/g, "")
    .replace(/：/g, ": ")
    .replace(/，/g, ", ")
    .replace(/。/g, ".")
    .replace(/（/g, " (")
    .replace(/）/g, ")")
    .replace(/\s+/g, " ")
    .replace(/\s+\./g, ".")
    .trim();
}

export function localizeGameView(view: GameView, language: Language): GameView {
  return {
    ...view,
    phaseLabel: translateChineseGameText(view.phaseLabel, language),
    goldLabel: view.goldTile ? tileDisplayLabel(view.goldTile.label, language) : translate(language, "hud.noGold"),
    players: Object.fromEntries(
      Object.entries(view.players).map(([seat, player]) => [seat, localizePlayerView(player, language)]),
    ) as GameView["players"],
    logs: view.logs.map((log) => translateChineseGameText(log, language)),
    settlement: view.settlement ? localizeSettlementView(view.settlement, language) : undefined,
    responseCue: view.responseCue
      ? {
          ...view.responseCue,
          responderLabel: seatDisplayLabel(view.responseCue.responder, language),
          title: translateChineseGameText(view.responseCue.title, language),
          detail: translateChineseGameText(view.responseCue.detail, language),
        }
      : undefined,
    actionCue: view.actionCue
      ? {
          ...view.actionCue,
          label: actionCueLabels[language][view.actionCue.kind],
          text: translateChineseGameText(view.actionCue.text, language),
          seatLabel: view.actionCue.seat ? seatDisplayLabel(view.actionCue.seat, language) : undefined,
        }
      : undefined,
  };
}

function localizePlayerView(player: PlayerView, language: Language): PlayerView {
  return {
    ...player,
    name: language === "zh" ? player.name : playerNameEnglish[player.name] ?? player.name,
    seatLabel: seatDisplayLabel(player.seat, language),
    role: language === "zh" ? player.role : roleEnglish[player.role] ?? player.role,
  };
}

function localizeSettlementView(settlement: SettlementView, language: Language): SettlementView {
  return {
    ...settlement,
    winnerLabel: settlement.winner ? seatDisplayLabel(settlement.winner, language) : undefined,
    summary: translateChineseGameText(settlement.summary, language),
    nextDealerLabel: translateChineseGameText(settlement.nextDealerLabel, language),
    rows: settlement.rows.map((row) => ({
      ...row,
      seatLabel: seatDisplayLabel(row.seat, language),
      reason: translateChineseGameText(row.reason, language),
    })),
  };
}

export function displayTileSrLabel(tile: ViewTile | undefined, language: Language): string {
  return tileDisplayLabel(tile?.label, language);
}
