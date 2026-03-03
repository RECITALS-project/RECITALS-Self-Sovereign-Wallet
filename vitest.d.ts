/**
 * Type declarations for vitest so the IDE and tsc can resolve `import { describe, it, expect } from 'vitest'`
 * when node_modules is not yet installed or not visible. Run `npm install` to use the real package types.
 */
declare module 'vitest' {
  export function describe(name: string, fn: () => void): void
  export function it(name: string, fn: () => void | Promise<unknown>): void
  export function beforeAll(fn: () => void | Promise<unknown>): void
  export function expect<T>(value: T): {
    toBe(expected: unknown): void
    toEqual(expected: unknown): void
    toContain(expected: unknown): void
    toBeDefined(): void
    toBeGreaterThan(n: number): void
    [key: string]: unknown
  }
}
