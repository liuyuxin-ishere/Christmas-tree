/*
  功能：按动画进度刷新左侧代码流和右侧祝福文字的显示状态。
*/
import { CODE_LINES } from "./config.js?v=8";

export function createHud() {
  const codeEl = document.getElementById("code");
  const wishEl = document.getElementById("wish");
  let lastShown = -1;
  let lastWish = null;
  let lastCodeShow = null;

  function update(state) {
    const shown = Math.min(CODE_LINES.length, 1 + Math.floor(state.t / 1.15));
    if (shown !== lastShown) {
      lastShown = shown;
      codeEl.innerHTML = CODE_LINES.slice(0, shown).map((line, i) => {
        if (i === 0) return line;
        return `<span class="ln">${i}</span>${line}`;
      }).join("\n");
    }
    const codeShow = state.t > 0.2;
    if (codeShow !== lastCodeShow) {
      lastCodeShow = codeShow;
      codeEl.classList.toggle("show", codeShow);
    }
    if (state.wish !== lastWish) {
      lastWish = state.wish;
      wishEl.classList.toggle("show", state.wish);
    }
  }

  function reset() {
    wishEl.classList.add("instant");
    codeEl.classList.remove("show");
    wishEl.classList.remove("show");
    lastShown = -1;
    lastWish = null;
    lastCodeShow = null;
    codeEl.textContent = "";
    requestAnimationFrame(() => wishEl.classList.remove("instant"));
  }

  return { update, reset };
}
