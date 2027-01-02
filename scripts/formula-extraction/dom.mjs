export const normalize = value => value.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

export function* descendants(node) {
  yield node;
  for (const child of node.childNodes ?? []) yield* descendants(child);
}

export const attr = (node, key) => node?.attrs?.find(item => item.name === key)?.value;
export const cls = (node, name) => attr(node, "class")?.split(/\s+/u).includes(name);
const clean = text => text.normalize("NFKC").replace(/\s+/gu, " ").trim();
export const inline = node => clean([...descendants(node)].filter(n => n.nodeName === "#text").map(n => n.value).join(""));
export const withBreaks = node => clean([...descendants(node)].map(n =>
  n.nodeName === "#text" ? n.value : n.nodeName === "br" ? " " : "").join(""));

export function tableRows(table, text) {
  return [...descendants(table)].filter(n => n.nodeName === "tr").flatMap(row => {
    const cells = row.childNodes.filter(n => ["th", "td"].includes(n.nodeName));
    return cells.length === 2 && cells[0].nodeName === "th" && cells[1].nodeName === "td"
      ? [[text(cells[0]).replace(/\s+/gu, ""), text(cells[1]), cells[1]]] : [];
  });
}
