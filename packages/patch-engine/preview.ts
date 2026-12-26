import type { Issue } from '../rules';
export function preview(i: Issue, input: string) {
  const label = input.trim();
  if (!label || label.length > 90 || /[<>&"{}\x00-\x1f]/.test(label)) throw Error('Use 1–90 plain text characters for the action.');
  let code = i.code;
  if (i.icon) code = code.slice(0, i.icon) + ' aria-hidden="true"' + code.slice(i.icon);
  const [a, b] = i.remove || [i.offset, i.offset];
  return code.slice(0, a) + (i.remove ? '' : ' ') + 'aria-label="' + label + '"' + code.slice(b);
}
