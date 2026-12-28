// LiveDub site: the live demo at the top and the search over the questions. No outside requests.
(() => {
  "use strict";

  // --- The examples: one player; the two switches choose which recording it plays.
  const box = document.getElementById("watch-box");
  if (box) {
    const video = document.getElementById("watch-video");
    const note = document.getElementById("watch-note");
    const NOTES = {
      "gta6-dub": "GTA VI с готовой русской озвучкой: LiveDub узнаёт реплику по субтитру и включает её запись. От субтитра до звука — около 0,3 с.",
      "gta6-voice": "GTA VI голосами дикторов LiveDub: у каждого героя свой голос. Диктор начинает говорить в среднем через 0,6 секунды после субтитра.",
      "gta5-dub": "GTA V с готовой русской озвучкой: катсцены идут целыми дорожками, реплики в игре — по субтитрам. От субтитра до звука — около 0,3 с.",
      "gta5-voice": "GTA V в режиме «Одним голосом»: все реплики читает один диктор, как в закадровом переводе. Диктор начинает говорить в среднем через 0,7 секунды после субтитра.",
    };
    const chosen = { game: "gta6", voice: "dub" };
    box.addEventListener("click", (event) => {
      const button = event.target.closest("button[data-game], button[data-voice]");
      if (!button) return;
      const kind = button.dataset.game ? "game" : "voice";
      if (chosen[kind] === button.dataset[kind]) return;
      chosen[kind] = button.dataset[kind];
      for (const other of button.parentElement.children) {
        other.classList.toggle("on", other === button);
        other.setAttribute("aria-pressed", String(other === button));
      }
      const name = `${chosen.game}-${chosen.voice}`;
      // (The same moment of the same game stays on screen when only the voice is changed.)
      const at = kind === "voice" ? video.currentTime : 0;
      const playing = !video.paused;
      video.poster = `assets/demo/${chosen.game}.jpg`;
      video.src = `assets/demo/${name}.mp4`;
      note.textContent = NOTES[name];
      if (at > 0 || playing) {
        video.addEventListener("loadedmetadata", () => {
          video.currentTime = at;
          if (playing) video.play().catch(() => {});
        }, { once: true });
        video.load();
      }
    });
  }

  // --- The demo: a subtitle appears in the frame, a moment later the voice speaks and the original is turned down.
  const sub = document.getElementById("demo-sub");
  const who = document.getElementById("demo-who");
  const meta = document.getElementById("demo-meta");
  const bars = document.getElementById("demo-bars");
  const duck = document.getElementById("demo-duck");
  const duckValue = document.getElementById("demo-duck-value");
  const LINES = [
    { name: "Марк", text: "Ты это слышал?", voice: "Виктор", after: "0,72" },
    { name: "Лина", text: "Тихо. Они уже на этаже.", voice: "Диана", after: "0,69" },
    { name: "Марк", text: "Тогда уходим через крышу. Быстро!", voice: "Виктор", after: "0,84" },
    { name: "Лина", text: "Подожди… Дверь не заперта.", voice: "Диана", after: "0,75" },
  ];
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (bars) {
    const COUNT = 36;
    for (let i = 0; i < COUNT; i += 1) bars.appendChild(document.createElement("i"));
    const sticks = [...bars.children];
    const shape = (level) => sticks.forEach((stick, i) => {
      const middle = 1 - Math.abs(i - (COUNT - 1) / 2) / (COUNT / 2);
      stick.style.height = `${Math.max(8, level * (0.35 + 0.65 * middle) * (0.45 + Math.random() * 0.55) * 100)}%`;
    });
    const setDuck = (percent) => { duck.style.width = `${percent}%`; duckValue.textContent = `${percent} %`; };
    const wait = (ms) => new Promise((done) => setTimeout(done, ms));

    const say = async (line) => {
      sub.classList.add("out");
      await wait(260);
      sub.innerHTML = "";
      const name = document.createElement("b");
      name.textContent = `${line.name}:`;
      sub.append(name, ` ${line.text}`);
      sub.classList.remove("out");
      await wait(720);
      who.textContent = line.name;
      meta.textContent = `голос через ${line.after} с · диктор ${line.voice}`;
      bars.classList.add("on");
      setDuck(20);
      const spoken = 900 + line.text.length * 55;
      const started = performance.now();
      while (performance.now() - started < spoken) {
        const along = (performance.now() - started) / spoken;
        shape(0.55 + 0.45 * Math.sin(along * Math.PI));
        await wait(110);
      }
      bars.classList.remove("on");
      sticks.forEach((stick) => { stick.style.height = "8%"; });
      setDuck(100);
      await wait(1100);
    };

    if (still) {
      shape(0.8);
      bars.classList.add("on");
      setDuck(20);
    } else {
      let seen = true;
      new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; }).observe(bars);
      (async () => {
        for (let i = 0; ; i = (i + 1) % LINES.length) {
          while (!seen || document.hidden) await wait(400);
          await say(LINES[i]);
        }
      })();
    }
  }

  // --- The questions: typing narrows the list; a group with nothing left is hidden.
  const input = document.getElementById("faq-search");
  const count = document.getElementById("faq-count");
  const empty = document.getElementById("faq-empty");
  const groups = [...document.querySelectorAll(".faq-group")];
  const all = [...document.querySelectorAll(".faq-group details")];
  const plain = (text) => text.toLowerCase().replace(/ё/g, "е");
  const texts = new Map(all.map((one) => [one, plain(one.textContent)]));
  const word = (n) => {
    const last = n % 10, two = n % 100;
    if (last === 1 && two !== 11) return "вопрос";
    if (last >= 2 && last <= 4 && (two < 12 || two > 14)) return "вопроса";
    return "вопросов";
  };

  const narrow = () => {
    const asked = plain(input.value).split(/\s+/).filter(Boolean);
    let shown = 0;
    for (const one of all) {
      const fits = asked.every((part) => texts.get(one).includes(part));
      one.hidden = !fits;
      if (fits) shown += 1;
      if (asked.length && fits && shown <= 3) one.open = true;
      if (!asked.length) one.open = false;
    }
    for (const group of groups) group.hidden = !group.querySelector("details:not([hidden])");
    empty.hidden = shown > 0;
    count.textContent = asked.length ? `Найдено: ${shown} ${word(shown)}` : `Всего ${all.length} ${word(all.length)}`;
  };
  if (input) {
    input.addEventListener("input", narrow);
    narrow();
  }

  // A link to one question (#q-...) opens it.
  const openAsked = () => {
    const target = location.hash.startsWith("#q-") && document.getElementById(location.hash.slice(1));
    if (target && target.tagName === "DETAILS") { target.open = true; target.scrollIntoView({ block: "center" }); }
  };
  window.addEventListener("hashchange", openAsked);
  openAsked();
})();
