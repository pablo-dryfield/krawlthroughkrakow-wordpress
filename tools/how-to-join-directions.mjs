// Both How to Join builders start from historical WordPress captures.
// Update the pin and its label together without rewriting the map iframe.
export function updateHowToJoinDirections(html) {
  const captured = 'href="https://maps.app.goo.gl/NJc4qnZhBWhVTpkA9"';
  const current = 'href="https://maps.app.goo.gl/XYznqevfYK7WULX36"';
  if (html.split(captured).length !== 3) {
    throw new Error('Review the How to Join map pin and Adam Statue label');
  }
  return html.replaceAll(captured, current);
}
