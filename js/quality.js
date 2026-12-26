/*
  功能：按桌面或移动端给出渲染质量档位，保证极光、倒影和泛光都保留，只降低分辨率和空转开销。
*/
export function createQuality(mobile) {
  const isMobile = !!mobile;
  return {
    mobile: isMobile,
    aurora: true,
    reflection: true,
    bloom: true,
    dprCap: isMobile ? 1 : 1.75,
    fps: isMobile ? 30 : 60,
    skyDiv: isMobile ? 2 : 1,
    bloomDiv: isMobile ? 4 : 2,
    reflectDiv: isMobile ? 5 : 4,
    auroraCurtains: isMobile ? 2 : 3,
    auroraOctaves: isMobile ? 2 : 4,
    skipIdleFeathers: true,
    skipIdleRibbon: true
  };
}

export function feathersVisible(state) {
  return (state.burst > 0.02 || state.gather > 0) && state.gather < 0.995;
}

export function ribbonVisible(state) {
  return state.ribbon > 0.01;
}
