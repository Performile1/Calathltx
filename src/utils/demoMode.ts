export type DemoMode = 'guest' | 'basic' | 'pro';
export function parseDemoMode(search: string): DemoMode | null {
  const mode = new URLSearchParams(search).get('demo');
  return mode === 'guest' || mode === 'basic' || mode === 'pro' ? mode : null;
}
