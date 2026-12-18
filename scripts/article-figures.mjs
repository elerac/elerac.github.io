// Keep each caption with its image when a row wraps on narrow screens.
export function articleFigures() {
  return tree => {
    let number = 0;
    for (const node of tree.children) {
      if (node.tagName !== 'p') continue;
      const images = node.children.filter(child => child.type !== 'text' || child.value.trim());
      if (!images.length || !images.every(child => child.tagName === 'img' && child.properties.title)) continue;
      const figures = images.map(image => ({
        type: 'element', tagName: 'figure', properties: {},
        children: [
          image,
          { type: 'element', tagName: 'figcaption', properties: {}, children: [
            { type: 'text', value: `Figure ${++number}. ${image.properties.title}` },
          ] },
        ],
      }));
      if (figures.length === 1) Object.assign(node, figures[0]);
      else {
        node.tagName = 'div';
        node.properties.className = ['figure-row'];
        node.children = figures;
      }
    }
  };
}
