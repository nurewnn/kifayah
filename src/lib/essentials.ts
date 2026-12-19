import type { EssentialNode, Scenario } from '@/types';

const MAX_NODES = 3;

/**
 * Projects verified scenarios into at most three essentials nodes, in source
 * order. The first node is primary. Source fields come from the scenario's
 * first step; they are empty only when the scenario has no steps.
 */
export function deriveEssentials(scenarios: Scenario[]): EssentialNode[] {
  return scenarios.slice(0, MAX_NODES).map((scenario, index) => {
    const first = scenario.steps[0];
    return {
      scenarioId: scenario.id,
      title: scenario.title,
      durationLabel: first?.timeLabel ?? '',
      source: first?.source ?? '',
      sourceRef: first?.sourceRef ?? '',
      primary: index === 0,
    };
  });
}
