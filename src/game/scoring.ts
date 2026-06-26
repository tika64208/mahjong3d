import { SEAT_ORDER } from "./tiles";
import type { ScoreDelta, Seat, WinType } from "./types";

export const LONGYAN_WIN_BASE_POINTS = {
  discard: 1,
  selfDraw: 2,
  robKong: 2,
  qiangJin: 4,
  youJin: 4,
  threeGold: 4,
  doubleYou: 8,
  tripleYou: 16,
} satisfies Record<WinType, number>;

const DISCARD_EXTRA_PAYMENT = 1;

type WinDeltaOptions = {
  winner: Seat;
  dealer: Seat;
  winType: WinType;
  discarder?: Seat;
};

export function getLongyanWinBasePoints(winType: WinType): number {
  return LONGYAN_WIN_BASE_POINTS[winType];
}

export function buildWinDeltas({ winner, dealer, winType, discarder }: WinDeltaOptions): ScoreDelta[] {
  const basePoints = getLongyanWinBasePoints(winType);

  if (winType === "discard") {
    return buildDiscardWinDeltas(winner, dealer, basePoints, discarder);
  }

  if (winType === "robKong" && discarder) {
    return buildRobKongDeltas(winner, dealer, basePoints, discarder);
  }

  return buildSelfPaidWinDeltas(winner, dealer, winType, basePoints);
}

function buildSelfPaidWinDeltas(winner: Seat, dealer: Seat, winType: WinType, basePoints: number): ScoreDelta[] {
  let income = 0;

  const deltas = SEAT_ORDER.map((seat) => {
    if (seat === winner) return { seat, delta: 0, reason: winReason(winType, true) };
    const payment = paymentForSeat(basePoints, winner, seat, dealer);
    income += payment;
    return { seat, delta: -payment, reason: winReason(winType, false) };
  });

  return deltas.map((delta) => (delta.seat === winner ? { ...delta, delta: income } : delta));
}

function buildDiscardWinDeltas(winner: Seat, dealer: Seat, basePoints: number, discarder?: Seat): ScoreDelta[] {
  let income = 0;

  const deltas = SEAT_ORDER.map((seat) => {
    if (seat === winner) return { seat, delta: 0, reason: "点炮胡收入" };
    const extra = seat === discarder ? DISCARD_EXTRA_PAYMENT : 0;
    const payment = paymentForSeat(basePoints, winner, seat, dealer) + extra;
    income += payment;
    return { seat, delta: -payment, reason: seat === discarder ? "点炮支付" : "点炮连带支付" };
  });

  return deltas.map((delta) => (delta.seat === winner ? { ...delta, delta: income } : delta));
}

function buildRobKongDeltas(winner: Seat, dealer: Seat, basePoints: number, discarder: Seat): ScoreDelta[] {
  const totalPayment = SEAT_ORDER.reduce((total, seat) => {
    if (seat === winner) return total;
    return total + paymentForSeat(basePoints, winner, seat, dealer);
  }, 0);

  return SEAT_ORDER.map((seat) => {
    if (seat === winner) return { seat, delta: totalPayment, reason: "抢杠收入" };
    if (seat === discarder) return { seat, delta: -totalPayment, reason: "抢杠全包支付" };
    return { seat, delta: 0, reason: "未结算" };
  });
}

function paymentForSeat(basePoints: number, winner: Seat, payer: Seat, dealer: Seat): number {
  return basePoints * (winner === dealer || payer === dealer ? 2 : 1);
}

function winReason(winType: WinType, income: boolean): string {
  if (winType === "threeGold") return income ? "三金倒收入" : "三金倒支付";
  if (winType === "qiangJin") return income ? "抢金收入" : "抢金支付";
  if (winType === "youJin") return income ? "单游收入" : "单游支付";
  if (winType === "doubleYou") return income ? "双游收入" : "双游支付";
  if (winType === "tripleYou") return income ? "三游收入" : "三游支付";
  if (winType === "robKong") return income ? "抢杠收入" : "抢杠支付";
  return income ? "自摸收入" : "自摸支付";
}
