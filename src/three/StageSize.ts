import {createContext} from 'react';
// 横長用に作った 3D 場面を縦長でも使うための上書き（未指定なら何もしない）
export const StageSize = createContext<{w: number; h: number; fovScale: number; keys?: unknown[]} | null>(null);
