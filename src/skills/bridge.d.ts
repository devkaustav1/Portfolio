import type { gsap } from 'gsap';
import type { ScrollTrigger } from 'gsap/ScrollTrigger';
export function addSkills(options: { timeline: gsap.core.Timeline; canvas: HTMLCanvasElement; slot: HTMLElement; mover: HTMLElement; rows: NodeListOf<Element>; onPose?: (pose: { x: number; y: number; width: number; angle: number }, time: number) => void; start: number; shown: number; open: number; duration: number; gsap: typeof gsap; ScrollTrigger: typeof ScrollTrigger }): { refresh(): void; setActive(active: boolean): void; cleanup(): void };
