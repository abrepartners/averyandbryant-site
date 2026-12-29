export function initialPick(packages: { name: string }[], initialPackage?: string): string {
  return packages.find((p) => p.name === initialPackage)?.name ?? "";
}

export function togglePick(current: string, next: string): string {
  return current === next ? "" : next;
}
