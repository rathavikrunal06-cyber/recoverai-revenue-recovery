import { RecoveryChannel } from '../types';

/** Factual evaluation record: assign a policy before sending an action. */
export interface RecoveryEvaluationRecord {
  eventId: string;
  policy: 'STATIC_BASELINE' | 'ADAPTIVE_POLICY';
  amountPaise: number;
  channel: RecoveryChannel | 'STOPPED';
  eligible: boolean;
  recovered: boolean;
  directCostPaise: number;
  stoppedReason?: 'LOW_CONFIDENCE' | 'CONTACT_LIMIT' | 'DUPLICATE_RISK' | 'NO_CONSENT' | 'MANUAL_REVIEW' | 'OTHER';
}

export interface ChannelEvaluation {
  channel: RecoveryEvaluationRecord['channel'];
  attempted: number;
  recovered: number;
  recoveredGMVPaise: number;
}

export interface PolicyEvaluation {
  policy: RecoveryEvaluationRecord['policy'];
  totalEvents: number;
  eligibleEvents: number;
  stoppedEvents: number;
  recoveredEvents: number;
  eligibleGMVPaise: number;
  recoveredGMVPaise: number;
  unrecoveredGMVPaise: number;
  directCostPaise: number;
  recoveryRateByCount: number | null;
  recoveryRateByGMV: number | null;
  averageCostPerRecoveredPaise: number | null;
  channels: ChannelEvaluation[];
  stopReasons: Partial<Record<NonNullable<RecoveryEvaluationRecord['stoppedReason']>, number>>;
}

export interface EvaluationReport {
  baseline: PolicyEvaluation;
  adaptive: PolicyEvaluation;
  recoveryRateLiftPercentagePoints: number | null;
  gmvRecoveryLiftPercentagePoints: number | null;
  warnings: string[];
}

function percentage(numerator: number, denominator: number): number | null {
  if (denominator === 0) return null;
  return Number(((numerator / denominator) * 100).toFixed(2));
}

function summarisePolicy(policy: RecoveryEvaluationRecord['policy'], records: RecoveryEvaluationRecord[]): PolicyEvaluation {
  const eligible = records.filter((record) => record.eligible);
  const recovered = eligible.filter((record) => record.recovered);
  const eligibleGMVPaise = eligible.reduce((sum, record) => sum + record.amountPaise, 0);
  const recoveredGMVPaise = recovered.reduce((sum, record) => sum + record.amountPaise, 0);
  const directCostPaise = eligible.reduce((sum, record) => sum + record.directCostPaise, 0);
  const channelMap = new Map<RecoveryEvaluationRecord['channel'], ChannelEvaluation>();
  const stopReasons: PolicyEvaluation['stopReasons'] = {};

  for (const record of records) {
    const current = channelMap.get(record.channel) ?? { channel: record.channel, attempted: 0, recovered: 0, recoveredGMVPaise: 0 };
    if (record.eligible) current.attempted += 1;
    if (record.eligible && record.recovered) {
      current.recovered += 1;
      current.recoveredGMVPaise += record.amountPaise;
    }
    channelMap.set(record.channel, current);
    if (!record.eligible && record.stoppedReason) {
      stopReasons[record.stoppedReason] = (stopReasons[record.stoppedReason] ?? 0) + 1;
    }
  }

  return {
    policy,
    totalEvents: records.length,
    eligibleEvents: eligible.length,
    stoppedEvents: records.length - eligible.length,
    recoveredEvents: recovered.length,
    eligibleGMVPaise,
    recoveredGMVPaise,
    unrecoveredGMVPaise: eligibleGMVPaise - recoveredGMVPaise,
    directCostPaise,
    recoveryRateByCount: percentage(recovered.length, eligible.length),
    recoveryRateByGMV: percentage(recoveredGMVPaise, eligibleGMVPaise),
    averageCostPerRecoveredPaise: recovered.length === 0 ? null : Math.round(directCostPaise / recovered.length),
    channels: [...channelMap.values()].sort((a, b) => b.recoveredGMVPaise - a.recoveredGMVPaise),
    stopReasons,
  };
}

/** Produces a cohort comparison from observed outcomes; it never invents an outcome for an untried action. */
export function evaluateRecoveryPolicies(records: RecoveryEvaluationRecord[]): EvaluationReport {
  const baseline = summarisePolicy('STATIC_BASELINE', records.filter((record) => record.policy === 'STATIC_BASELINE'));
  const adaptive = summarisePolicy('ADAPTIVE_POLICY', records.filter((record) => record.policy === 'ADAPTIVE_POLICY'));
  const warnings: string[] = [];

  if (baseline.eligibleEvents === 0 || adaptive.eligibleEvents === 0) {
    warnings.push('Both cohorts need at least one eligible event before comparing recovery rates.');
  }
  if (baseline.eligibleEvents < 30 || adaptive.eligibleEvents < 30) {
    warnings.push('Small cohorts are directional only; collect at least 30 eligible events per cohort before drawing conclusions.');
  }
  if (records.some((record) => record.amountPaise < 0 || record.directCostPaise < 0)) {
    warnings.push('Negative amounts or costs were supplied; verify source data before reporting this result.');
  }

  return {
    baseline,
    adaptive,
    recoveryRateLiftPercentagePoints: baseline.recoveryRateByCount === null || adaptive.recoveryRateByCount === null
      ? null
      : Number((adaptive.recoveryRateByCount - baseline.recoveryRateByCount).toFixed(2)),
    gmvRecoveryLiftPercentagePoints: baseline.recoveryRateByGMV === null || adaptive.recoveryRateByGMV === null
      ? null
      : Number((adaptive.recoveryRateByGMV - baseline.recoveryRateByGMV).toFixed(2)),
    warnings,
  };
}
