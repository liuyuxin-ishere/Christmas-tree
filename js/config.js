/*
  功能：集中存放圣诞树场景常量、主题配色，以及左侧代码流要逐行显示的文案。
*/
export const CODE_LINES = [
  "noel.js",
  "// Christmas Eve",
  "const sky = aurora();",
  "let tree = snow.grow();",
  "tree.top(star);",
  "await wish();",
  "camera.dive();",
  "const dust = tree.burst();",
  "dust.gather();",
  'tree.glow("rose");',
  "star.trace(spiral);",
  "tree.top(theme);",
  'write("Merry Christmas");'
];

export const themes = {
  ice: { a: [0.82, 0.94, 1.0], b: [0.48, 0.78, 1.0], c: [1.0, 0.96, 0.82], ribbon: [0.9, 0.97, 1.0] },
  rose: { a: [1.0, 0.22, 0.58], b: [0.92, 0.06, 0.42], c: [1.0, 0.78, 0.4], ribbon: [1.0, 0.76, 0.92] },
  chroma: { a: [1.0, 0.45, 0.85], b: [0.35, 0.85, 1.0], c: [1.0, 0.9, 0.4], ribbon: [0.9, 0.7, 1.0] }
};

export const TREE_H = 6.55;
export const TREE_R = 2.72;
