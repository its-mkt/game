/* 게임 페이지 입구 공통: 공통 스타일을 불러오고 공통 틀에 게임을 끼워 그린다 */
import type { ComponentType, ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import Shell from './Shell';
import type { GameConfig } from './types';
import '../styles/common.scss';

export function mountGame(scene: Omit<GameConfig, 'Room'>, Room: ComponentType<{ units: ReactNode }>): void {
  createRoot(document.getElementById('app')!).render(<Shell game={{ ...scene, Room }} />);
}
