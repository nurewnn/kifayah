export type TabId = 'practise' | 'quick-guide' | 'tanya';

export type CaseCategory = 'natural-home' | 'infectious-covid' | 'fire-rentung';

export interface ScenarioChoice {
  id: string;
  label: string;
  isCorrect: boolean;
  consequence: string;
  guidance: string;
}

export interface ScenarioStep {
  id: string;
  timeLabel: string;
  prompt: string;
  context: string;
  choices: ScenarioChoice[];
  source: string;
  sourceRef: string;
  sourceUrl: string;
  reviewedBy: string;
}

export interface PrepKitItem {
  id: string;
  name: string;
  malayName: string;
  requiredFor: CaseCategory[];
  purpose: string;
  wrongNote?: string;
  source: string;
  sourceRef: string;
}

export interface MandiSequenceStep {
  id: string;
  order: number;
  title: string;
  detail: string;
  source: string;
}

export interface Scenario {
  id: CaseCategory;
  code: 'A' | 'B' | 'C';
  title: string;
  malayTitle: string;
  setting: string;
  leadAgency: string;
  keyShift: string;
  steps: ScenarioStep[];
}

export interface EssentialNode {
  scenarioId: CaseCategory;
  title: string;
  durationLabel: string;
  source: string;
  sourceRef: string;
  primary: boolean;
}

export interface QuickGuideCase {
  id: CaseCategory;
  title: string;
  malayTitle: string;
  leadAgency: string;
  purificationRule: string;
  documentsToPack: string[];
  actionSteps: {
    phase: string;
    items: string[];
  }[];
  source: string;
  sourceRef: string;
  reviewedBy: string;
}

export interface KnowledgeChunk {
  id: string;
  category: CaseCategory | 'fiqh-awareness' | 'general';
  state: string;
  title: string;
  keywords: string[];
  content: string;
  source: string;
  sourceRef: string;
  sourceUrl: string;
  reviewedBy: string;
}

export interface AgentTraceStep {
  step: string;
  status: 'passed' | 'clarify' | 'refused' | 'fallback';
  detail: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  citations?: { source: string; sourceRef: string; sourceUrl?: string }[];
  clarifyChips?: string[];
  trace?: AgentTraceStep[];
  engine?: 'gemini' | 'local-llm' | 'verified-fallback' | 'clarification' | 'refusal';
}
