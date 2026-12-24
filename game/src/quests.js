// quests.js — the five-task chain and the journal. A pure state machine: the game reports an interaction, this
// module advances the chain and hands back what to show and log.
import { QUESTS, OBJECTIVES } from './quest-data.js';

export { QUESTS, OBJECTIVES };

export function createQuestState() {
  return {
    step: 0,
    keys: false,
    signalLit: false,
    log: [ARRIVAL, QUESTS[0].intro],
    status: QUESTS.map((q, i) => (i === 0 ? 'active' : 'locked')),
    completed: 0,
  };
}

/** The objective the player is on now, or null once the chain is done. */
export function currentObjective(state) {
  return state.step < OBJECTIVES.length ? OBJECTIVES[state.step] : null;
}

export function currentQuest(state) {
  const objective = currentObjective(state);
  return objective ? QUESTS[objective.quest] : null;
}

export function isChainComplete(state) {
  return state.step >= OBJECTIVES.length;
}

/** Whether a quest (by index) is finished, active or still locked. */
export function questStatus(state, index) {
  return state.status[index];
}

/**
 * Report that the player used the objective's interactable. Returns the event for the game to react to:
 * { kind: 'objective' | 'quest-complete' | 'all-complete', quest, title, text }.
 */
export function completeObjective(state) {
  const objective = currentObjective(state);
  if (!objective) return null;
  const quest = QUESTS[objective.quest];
  const isLastOfQuest = state.step + 1 >= OBJECTIVES.length || OBJECTIVES[state.step + 1].quest !== objective.quest;
  state.log.push(objective.done);
  if (objective.interact === 'quarry-keys') state.keys = true;
  if (objective.interact === 'bridge-signal') state.signalLit = true;
  state.step += 1;
  let kind = 'objective';
  if (isLastOfQuest) {
    state.status[objective.quest] = 'done';
    state.completed += 1;
    kind = 'quest-complete';
    if (state.step >= OBJECTIVES.length) kind = 'all-complete';
    else {
      state.status[OBJECTIVES[state.step].quest] = 'active';
      state.log.push(QUESTS[OBJECTIVES[state.step].quest].intro);
    }
  }
  return { kind, quest, title: quest.title, text: objective.done, next: currentQuest(state) };
}

/** A discovery (bell, lighthouse, telescope) adds a journal line and marks the landmark found. */
export function logDiscovery(state, text) {
  state.log.push(text);
}

export const ARRIVAL = 'Day 1. You arrive at Vale Chapel with an empty journal and a whole valley ahead.';

/** The journal a runner has after finishing `step` objectives: every line completeObjective writes along the way. */
export function logForStep(step) {
  const log = [ARRIVAL, QUESTS[0].intro];
  for (let i = 0; i < step && i < OBJECTIVES.length; i++) {
    log.push(OBJECTIVES[i].done);
    const next = OBJECTIVES[i + 1];
    if (next && next.quest !== OBJECTIVES[i].quest) log.push(QUESTS[next.quest].intro);
  }
  return log;
}

/** The tracker line: objective text plus the hint of the quest it belongs to. */
export function trackerText(state) {
  const objective = currentObjective(state);
  if (!objective) return { title: 'The Vale is yours', objective: 'All five tasks complete. Roam, drive, discover.', hint: '' };
  const quest = QUESTS[objective.quest];
  return { title: quest.title, objective: objective.objective, hint: quest.hint, index: objective.quest + 1 };
}
