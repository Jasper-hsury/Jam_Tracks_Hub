// On a phone a row of buttons scrolls sideways, so the pressed one could sit out of view.
export function centerPressedButton(row) {
  const pressed = row?.querySelector('[aria-pressed="true"]');
  if (pressed) row.scrollLeft = pressed.offsetLeft - row.offsetLeft - (row.clientWidth - pressed.offsetWidth) / 2;
}
