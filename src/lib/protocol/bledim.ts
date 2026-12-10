import type { Caps, Driver, Effect } from './types.ts'
import { byte, clamp, pct } from './types.ts'

const SERVICE = '0000fff0-0000-1000-8000-00805f9b34fb'
const WRITE_CHAR = '0000fff1-0000-1000-8000-00805f9b34fb'
let seq = 0x10
export function frame(cmd: number, payload: number[] = []): Uint8Array {
  const out = new Uint8Array(payload.length + 7)
  out.set([0x55, 0xaa, seq++ & 255, cmd, payload.length >> 8, payload.length & 255])
  out.set(payload.map(byte), 6)
  out[out.length - 1] = out.slice(0, -1).reduce((a, b) => a + b, 0) & 255
  return out
}
export function serialCodeFrame(now = new Date()): Uint8Array {
  return frame(0x89, [now.getSeconds(), now.getMilliseconds() & 255])
}
const from100 = (v: number) => Math.round(pct(v) * 255 / 100)
export const effects: Effect[] = []
export const bledim: Driver = {
  id: 'bledim', keysStateByName: true, label: 'BLEDIM-B',
  service: SERVICE, writeChar: WRITE_CHAR,
  minGapMs: 30, chunkSize: 20, writeWithResponse: false,
  hasChannels: false, channelValues: [1, 2, 3, 4],
  matches: (name) => /^(BLEDIM(?:-B)?|LanQianTech)$/i.test(name),
  caps: (): Caps => ({ rgb: true, white: false, cct: false, speed: false, effects: false, scenes: false, custom: false, sensitivity: false }),
  effects: () => effects,
  onConnect: () => [],
  power: (on) => frame(0x80, [on ? 1 : 0]),
  rgb: (r, g, b) => frame(0x82, [0, byte(r), byte(g), byte(b), 0, 0, 255, 0, 128, 0, 0, 0]),
  white: (v) => frame(0x82, [0, from100(v), from100(v), from100(v), 0, 0, 255, 0, 128, 0, 0, 0]),
  brightness: (v) => frame(0x88, [2, from100(v), 0, 0, 0, 0]),
}
export const switchChannelsFrame = (qty: number) => frame(0x86, [clamp(qty, 1, 4)])
export const readInfoFrame = (selector = 0) => frame(0x87, [selector])
export const audioSenseFrame = (v: number) => frame(0x8c, [from100(v)])
