/*
  功能：按动画阶段播放漩涡、爆炸、聚合、丝带攀升和树顶装饰音效，并在树聚合后循环圣诞纯音乐。
*/
function makeClip(src, loop, volume) {
  const audio = new Audio(src);
  audio.loop = !!loop;
  audio.volume = volume;
  audio.preload = "auto";
  audio.setAttribute("playsinline", "");
  audio.setAttribute("webkit-playsinline", "");
  audio.style.display = "none";
  document.body.appendChild(audio);
  return audio;
}

export function createAudio() {
  const clips = {
    vortex: makeClip("./assets/audio/vortex.mp3", true, 0.28),
    burst: makeClip("./assets/audio/burst.mp3", false, 0.55),
    gather: makeClip("./assets/audio/gather.mp3", false, 0.48),
    ribbon: makeClip("./assets/audio/ribbon.mp3", true, 0.26),
    ornament: makeClip("./assets/audio/ornament.mp3", false, 0.5),
    music: makeClip("./assets/audio/christmas.mp3", true, 0.38)
  };
  let enabled = true;
  let unlocked = false;
  let burstPlayed = false;
  let gatherPlayed = false;
  let ornamentPlayed = false;

  function play(clip) {
    if (!enabled || !unlocked) return;
    const task = clip.play();
    if (task && task.catch) task.catch(() => {});
  }

  function stop(clip) {
    clip.pause();
    if (!clip.loop) clip.currentTime = 0;
  }

  function stopAll() {
    Object.values(clips).forEach((clip) => {
      clip.pause();
      clip.currentTime = 0;
    });
  }

  function unlock() {
    if (unlocked) return;
    unlocked = true;
    if (!enabled) return;
    Object.values(clips).forEach((clip) => {
      clip.muted = true;
      const task = clip.play();
      const finish = () => {
        clip.pause();
        clip.currentTime = 0;
        clip.muted = false;
      };
      if (task && task.then) task.then(finish).catch(() => {
        clip.muted = false;
        unlocked = false;
      });
      else finish();
    });
  }

  function setEnabled(on) {
    enabled = !!on;
    if (!enabled) stopAll();
  }

  function reset() {
    burstPlayed = false;
    gatherPlayed = false;
    ornamentPlayed = false;
    stopAll();
  }

  function update(state) {
    if (!enabled || !unlocked) {
      if (!enabled) stopAll();
      return;
    }

    const vortexOn = state.vortex > 0.2 && state.burst < 0.08 && state.gather < 0.05;
    if (vortexOn) play(clips.vortex);
    else stop(clips.vortex);

    if (state.burst > 0.18 && !burstPlayed) {
      burstPlayed = true;
      clips.burst.currentTime = 0;
      play(clips.burst);
    }

    if (state.gather > 0.12 && !gatherPlayed) {
      gatherPlayed = true;
      clips.gather.currentTime = 0;
      play(clips.gather);
    }

    const ribbonOn = state.ribbon > 0.02 && state.ribbon < 0.995;
    if (ribbonOn) play(clips.ribbon);
    else stop(clips.ribbon);

    if (state.top > 0.04 && !ornamentPlayed) {
      ornamentPlayed = true;
      clips.ornament.currentTime = 0;
      play(clips.ornament);
    }

    if (state.gather >= 0.995) play(clips.music);
    else stop(clips.music);
  }

  return { unlock, update, reset, setEnabled, isEnabled: () => enabled, isUnlocked: () => unlocked };
}
