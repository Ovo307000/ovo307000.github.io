import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { resolveArchitectureLayout } from '../src/components/projects/architectureLayout.ts';

// Astro serializes plain values and arrays as tagged pairs in island props.
function unpack([tag, value]) {
  if (tag === 1) return value.map(unpack);
  assert.equal(tag, 0);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, unpack(item)]));
}

function verifyFlow(flow, width) {
  const { layout, route, rect, height } = resolveArchitectureLayout(flow, width);
  const cards = Object.values(layout.nodes).map(rect);
  const labels = Object.values(layout.routes).filter(link => link.label).map(link => rect(link.label));
  assert.equal(cards.length + labels.length, 7);
  if (layout.nodes.reopen) {
    assert.equal(flow.connections.find(link => link.to === 'right').from, 'reopen');
    assert.equal(route(layout.routes.right.points)[0][1], rect(layout.nodes.reopen).top + rect(layout.nodes.reopen).height);
  }
  const boxes = [...cards, ...labels];
  for (const [index, box] of boxes.entries()) {
    const right = box.left + box.width;
    const bottom = box.top + box.height;
    assert.ok(box.left >= 0 && box.top >= 0 && right <= width && bottom <= height + 0.001);
    for (const other of boxes.slice(index + 1)) {
      assert.ok(right <= other.left || bottom <= other.top ||
        other.left + other.width <= box.left || other.top + other.height <= box.top);
    }
  }
  for (const link of flow.connections) {
    const points = route(layout.routes[link.id].points);
    const target = rect(layout.nodes[link.to]);
    assert.deepEqual(points.at(-1), [target.left + target.width / 2, target.top]);
    for (const [x, y] of points) assert.ok(x >= 0 && x <= width && y >= 0 && y <= height);
  }
}

for (const id of ['sky-take-out', 'pawlink', 'lease', 'kcd2-mods']) {
  test(id + ' renders the overview, both flows and all arrows before hydration', () => {
    const file = new URL('../dist/architecture/' + id + '/index.html', import.meta.url);
    const html = readFileSync(file, 'utf8');
    const props = html.match(/<astro-island [^>]* props="([^"]+)"/)[1].replaceAll('&quot;', '"');
    const project = unpack(JSON.parse(props).architecture);
    const body = html.split('<astro-island ')[1].split('>').slice(1).join('>');
    assert.doesNotMatch(body, /待核实|占位实现/);
    assert.equal(project.flows.length, 2);
    const diagrams = [project, ...project.flows];
    const arrows = diagrams.flatMap(diagram => diagram.connections);
    assert.equal(body.match(/project-architecture-edge"/g).length, arrows.length);
    const markers = [...body.matchAll(/<marker [^>]*id="([^"]+)"/g)].map(match => match[1]);
    assert.equal(new Set(markers).size, markers.length);
    for (const diagram of diagrams) {
      assert.ok(body.includes(diagram.title));
      for (const node of diagram.nodes) assert.ok(body.includes(node.title), node.title);
    }
    if (id === 'pawlink') assert.ok(project.flows[1].mobile.nodes.reopen);
    if (id === 'sky-take-out') {
      for (const width of [326, 327, 338, 349, 350, 552, 679, 680]) {
        const view = resolveArchitectureLayout(project, width);
        for (const node of project.nodes) {
          const box = view.rect(view.layout.nodes[node.id]);
          const minHeight = 50 + 18 * view.details(node).split('\n').length;
          assert.ok(box.height >= minHeight && box.top + minHeight <= view.height);
        }
      }
    }
    for (const flow of project.flows) {
      for (const width of [272, 320, 326, 350, 390, 527, 528, 552, 680, 700]) verifyFlow(flow, width);
    }
  });
}
