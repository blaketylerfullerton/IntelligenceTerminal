'use client';
import { useSyncExternalStore } from 'react';

export const assets = [
  { symbol: 'SPX', name: 'S&P 500', price: 6089.24, change: .82, category: 'INDEX' },
  { symbol: 'IXIC', name: 'NASDAQ', price: 19859.77, change: 1.24, category: 'INDEX' },
  { symbol: 'NVDA', name: 'NVIDIA', price: 142.87, change: 2.36, category: 'EQUITY' },
  { symbol: 'AAPL', name: 'Apple', price: 243.12, change: -.38, category: 'EQUITY' },
  { symbol: 'MSFT', name: 'Microsoft', price: 448.36, change: .67, category: 'EQUITY' },
  { symbol: 'ACHR', name: 'Archer Aviation', price: 9.42, change: 4.18, category: 'EQUITY' },
  { symbol: 'BTC', name: 'Bitcoin', price: 98426.50, change: 1.92, category: 'CRYPTO' },
  { symbol: 'XAU', name: 'Gold', price: 2658.40, change: -.24, category: 'COMMODITY' },
];
export function seeded(seed: number) { return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
const random = seeded(42);
export const history = (seed: number, trend = 1, count = 38) => { const r = seeded(seed); let v = 40; return Array.from({ length: count }, (_, i) => ({ time: i, value: v += (r() - .47) * 7 + trend * .35 })); };
export type TerminalState = {
  tick: number;
  nodes: { gpu: number; memory: number; temp: number; power: number; throughput: number; latency: number; tps: number }[];
  markets: (typeof assets[number] & { series: {time: number; value: number}[] })[];
  requests: number[]; tokens: number; network: number; events: { time: string; message: string }[];
};
const initial: TerminalState = {
  tick: 0,
  nodes: [{ gpu: 78, memory: 96.4, temp: 64, power: 186, throughput: 8.42, latency: 24, tps: 142 }, { gpu: 62, memory: 82.1, temp: 58, power: 162, throughput: 6.18, latency: 31, tps: 118 }],
  markets: assets.map((asset, i) => ({ ...asset, series: history(32 + i * 55, Math.sign(asset.change)) })),
  requests: [12, 8, 4, 0], tokens: 2847392, network: 14.6,
  events: [{ time: '00:00:00', message: 'Inference fabric initialized. All systems nominal.' }],
};
let state = initial;
let timer: ReturnType<typeof setInterval> | null = null;
const subscribers = new Set<() => void>();
function advance() {
  const tick = state.tick + 1;
  const nodes = state.nodes.map((n, i) => {
    const gpu = Math.max(35, Math.min(94, n.gpu + (random() - .5) * 3.2 + (i ? 62 : 78) * .002 - n.gpu * .002));
    return { gpu, memory: Math.max(64, Math.min(120, n.memory + (random() - .5) * .12)), temp: 40 + gpu * .31, power: 70 + gpu * 1.48, throughput: gpu * .108, latency: 44 - gpu * .25, tps: Math.round(gpu * 1.84) };
  });
  const messages = ['Attention cluster synchronized', 'KV cache optimized · 98.2% hit rate', 'Node 02 heartbeat received', 'Embedding batch completed · 256 vectors', 'Inference request routed to Node 01', 'Model weights verified · checksum valid'];
  state = { ...state, tick, nodes, network: nodes.reduce((a, n) => a + n.throughput, 0),
    tokens: state.tokens + Math.round(nodes.reduce((a, n) => a + n.tps, 0) * 1.5),
    requests: state.requests.map((v, i) => i === 3 ? 0 : Math.max(1, Math.min(24, v + (random() > .55 ? 1 : -1)))),
    markets: state.markets.map((a) => { const delta = (random() - .49) * a.price * .00008; return { ...a, price: a.price + delta, change: a.change + delta / a.price * 100, series: [...a.series.slice(1), { time: tick + 38, value: a.series.at(-1)!.value + delta / a.price * 12000 }] }; }),
    events: tick % 5 === 0 ? [{ time: new Date().toLocaleTimeString('en-GB'), message: messages[Math.floor(random() * messages.length)] }, ...state.events].slice(0, 5) : state.events,
  };
  subscribers.forEach(fn => fn());
}
function subscribe(fn: () => void) {
  subscribers.add(fn);
  if (!timer) timer = setInterval(advance, 1500);
  return () => { subscribers.delete(fn); if (!subscribers.size && timer) { clearInterval(timer); timer = null; } };
}
export function useSimulation() { return useSyncExternalStore(subscribe, () => state, () => initial); }
export const number = (n: number, digits = 2) => n.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
