/** Preserve normal keyboard behaviour for buttons, links, forms and open dialogs. */
export function isInterfaceTarget(target: EventTarget | null, code: string): boolean {
  if (!(target instanceof Element)) return false
  if (target.closest('input, select, textarea, [contenteditable="true"], dialog[open]')) return true
  return code === 'Space' && Boolean(target.closest('button, a, summary'))
}
