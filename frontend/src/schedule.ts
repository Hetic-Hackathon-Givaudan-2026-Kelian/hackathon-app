/** Le calendrier estimé d'une demande : prise en charge, échantillons, facture.
 *
 *  Hypothèses de démonstration : on ne connaît pas le planning réel de Givaudan
 *  (labos, stocks, transport). En production, ces délais viendraient de leurs outils
 *  de planification, derrière la même interface. On affiche donc des fourchettes,
 *  toujours marquées « estimation ».
 */
import { stepDate, type Brief } from "./briefs";

/** Les délais moyens supposés, en jours ouvrés (sauf mention contraire). */
export const DELAY_ASSUMPTIONS = {
  takenInCharge: { min: 1, max: 2 },
  samplesShipped: { min: 5, max: 10 },
  samplesDelivered: { min: 2, max: 4 },
  /** Jours calendaires entre l'expédition de la commande et sa livraison. */
  orderTransportDays: 3,
  paymentTermDays: 30,
};

export type MilestoneStatus = "done" | "estimated" | "rule";

export type Milestone = {
  label: string;
  status: MilestoneStatus;
  text: string;
};

type DateRange = { from: Date; to: Date };

function addBusinessDays(start: Date, days: number): Date {
  const date = new Date(start);
  let added = 0;
  while (added < days) {
    date.setDate(date.getDate() + 1);
    const weekDay = date.getDay();
    if (weekDay !== 0 && weekDay !== 6) added += 1;
  }
  return date;
}

function addDays(start: Date, days: number): Date {
  const date = new Date(start);
  date.setDate(date.getDate() + days);
  return date;
}

/** Une estimation n'est jamais dans le passé : au plus tôt, elle commence demain. */
function notBefore(range: DateRange, today: Date): DateRange {
  const tomorrow = addBusinessDays(today, 1);
  if (range.from >= tomorrow) return range;
  const length = range.to.getTime() - range.from.getTime();
  return { from: tomorrow, to: new Date(tomorrow.getTime() + length) };
}

function shiftRange(
  base: DateRange,
  delay: { min: number; max: number },
): DateRange {
  return {
    from: addBusinessDays(base.from, delay.min),
    to: addBusinessDays(base.to, delay.max),
  };
}

const DAY_AND_MONTH: Intl.DateTimeFormatOptions = {
  day: "numeric",
  month: "long",
};

export function formatDay(date: Date): string {
  return date.toLocaleDateString("fr-FR", DAY_AND_MONTH).replace(/^1 /, "1er ");
}

/** « du 3 au 5 décembre », « du 28 novembre au 2 décembre » ou « le 3 décembre ». */
export function formatRange({ from, to }: DateRange): string {
  if (from.toDateString() === to.toDateString()) return `le ${formatDay(from)}`;
  if (from.getMonth() === to.getMonth()) {
    const firstDay = from.getDate() === 1 ? "1er" : String(from.getDate());
    return `du ${firstDay} au ${formatDay(to)}`;
  }
  return `du ${formatDay(from)} au ${formatDay(to)}`;
}

function actualDate(brief: Brief, step: number): Date | null {
  const date = stepDate(brief, step);
  return date ? new Date(date) : null;
}

function asRange(date: Date): DateRange {
  return { from: date, to: date };
}

export function estimatedSchedule(
  brief: Brief,
  today: Date = new Date(),
): Milestone[] {
  const created = new Date(brief.created_at);
  const takenInChargeOn = actualDate(brief, 2);
  const shippedOn = actualDate(brief, 3);
  const receivedOn = actualDate(brief, 4);

  const takenInCharge = takenInChargeOn
    ? asRange(takenInChargeOn)
    : notBefore(
        shiftRange(asRange(created), DELAY_ASSUMPTIONS.takenInCharge),
        today,
      );
  const shipped = shippedOn
    ? asRange(shippedOn)
    : notBefore(
        shiftRange(takenInCharge, DELAY_ASSUMPTIONS.samplesShipped),
        today,
      );
  const received = receivedOn
    ? asRange(receivedOn)
    : notBefore(shiftRange(shipped, DELAY_ASSUMPTIONS.samplesDelivered), today);

  // Une recommande ne repasse pas par les échantillons : pas d'étapes d'échantillons à estimer.
  const isReorder = brief.order != null && shippedOn == null;
  const milestones: Milestone[] = isReorder
    ? []
    : [
        takenInChargeOn
          ? {
              label: "Prise en charge de la demande",
              status: "done",
              text: `Faite le ${formatDay(takenInChargeOn)}`,
            }
          : {
              label: "Prise en charge de la demande",
              status: "estimated",
              text: `Estimée ${formatRange(takenInCharge)}`,
            },
        shippedOn
          ? {
              label: "Expédition des échantillons",
              status: "done",
              text: `Expédiés le ${formatDay(shippedOn)}`,
            }
          : {
              label: "Expédition des échantillons",
              status: "estimated",
              text: `Estimée ${formatRange(shipped)}`,
            },
        receivedOn
          ? {
              label: "Livraison des échantillons",
              status: "done",
              text: `Reçus le ${formatDay(receivedOn)}`,
            }
          : {
              label: "Livraison des échantillons",
              status: "estimated",
              text: `Estimée ${formatRange(received)}`,
            },
      ];

  const payment = `payable à ${DELAY_ASSUMPTIONS.paymentTermDays} jours`;
  if (brief.order) {
    const delivery = new Date(brief.order.estimated_delivery);
    const confirmed = new Date(brief.order.confirmed_at);
    const shippedOrder = addDays(
      delivery,
      -DELAY_ASSUMPTIONS.orderTransportDays,
    );
    const invoicedOn = shippedOrder > confirmed ? shippedOrder : confirmed;
    const dueOn = addDays(invoicedOn, DELAY_ASSUMPTIONS.paymentTermDays);
    // Une date déjà passée n'est plus une estimation : c'est ce qui était prévu.
    const deliveryPassed = delivery < today;
    const invoicePassed = invoicedOn < today;
    milestones.push({
      label: "Livraison de la commande",
      status: deliveryPassed ? "done" : "estimated",
      text: deliveryPassed
        ? `Prévue le ${formatDay(delivery)}`
        : `Estimée le ${formatDay(delivery)}`,
    });
    milestones.push({
      label: "Émission de la facture",
      status: invoicePassed ? "done" : "estimated",
      text: invoicePassed
        ? `Émise le ${formatDay(invoicedOn)}, échéance le ${formatDay(dueOn)}`
        : `Vers le ${formatDay(invoicedOn)}, à l'expédition de la commande, ${payment}`,
    });
  } else {
    milestones.push({
      label: "Émission de la facture",
      status: "rule",
      text: `À l'expédition de votre commande, ${payment}`,
    });
  }
  return milestones;
}

/** Ce qui attend le client juste après l'envoi de son brief, avec les dates estimées. */
export function nextStepsAfterSending(today: Date = new Date()): Milestone[] {
  const takenInCharge = shiftRange(
    asRange(today),
    DELAY_ASSUMPTIONS.takenInCharge,
  );
  const shipped = shiftRange(takenInCharge, DELAY_ASSUMPTIONS.samplesShipped);
  const received = shiftRange(shipped, DELAY_ASSUMPTIONS.samplesDelivered);
  return [
    {
      label: "Un expert prend en charge votre brief",
      status: "estimated",
      text: `Estimé ${formatRange(takenInCharge)} · il sélectionne les arômes à vous faire goûter`,
    },
    {
      label: "Vous recevez vos échantillons",
      status: "estimated",
      text: `Estimé ${formatRange(received)} · testez-les dans votre recette`,
    },
    {
      label: "Vous donnez votre avis, puis vous commandez",
      status: "rule",
      text: "Depuis votre espace client, quand vous êtes prêt",
    },
  ];
}
