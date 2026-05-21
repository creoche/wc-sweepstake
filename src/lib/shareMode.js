export function useShareMode() {
  return new URLSearchParams(window.location.search).has('share');
}
