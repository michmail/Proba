/* MIVIX New Year garland — independent bulbs with optional tap-to-pop effect. */
(() => {
  const colors = ["#ff465b", "#ffd15c", "#62c7ff", "#72dc91", "#c18aff", "#ff8c54"];
  const start = () => {
    const nav = document.querySelector("header.nav");
    if (nav && !nav.querySelector(".mivix-garland")) {
      const garland = document.createElement("div");
      garland.className = "mivix-garland";
      garland.setAttribute("aria-label", "Новогодняя гирлянда");
      garland.setAttribute("role", "group");
      const count = Math.max(11, Math.min(17, Math.floor(nav.clientWidth / 66)));
      for (let i = 0; i < count; i++) {
        const bulb = document.createElement("button");
        bulb.type = "button";
        bulb.className = "mivix-bulb";
        bulb.style.setProperty("--x", (3 + i * (94 / (count - 1))) + "%");
        bulb.style.setProperty("--bulb", colors[i % colors.length]);
        bulb.style.setProperty("--delay", (-Math.random() * 4).toFixed(2) + "s");
        bulb.style.setProperty("--speed", (1.7 + Math.random() * 2.5).toFixed(2) + "s");
        bulb.setAttribute("aria-label", "Лампочка гирлянды: нажмите для праздничного эффекта");
        // Каждая лампочка самостоятельно и плавно меняет цвет, даже если её не нажимать.
        let colorIndex = i % colors.length;
        const cycleColor = () => {
          let next = Math.floor(Math.random() * colors.length);
          if (next === colorIndex) next = (next + 1) % colors.length;
          colorIndex = next;
          bulb.style.setProperty("--bulb", colors[colorIndex]);
          window.setTimeout(cycleColor, 1900 + Math.random() * 2600);
        };
        window.setTimeout(cycleColor, 900 + Math.random() * 1800);
        bulb.addEventListener("click", () => {
          if (bulb.classList.contains("is-burst")) return;
          bulb.classList.add("is-burst");
          for (let j = 0; j < 9; j++) {
            const spark = document.createElement("i");
            const angle = Math.PI * 2 * j / 9 + Math.random() * .35;
            const distance = 18 + Math.random() * 19;
            spark.className = "mivix-spark";
            spark.style.setProperty("--spark", colors[(i + j) % colors.length]);
            spark.style.setProperty("--dx", (Math.cos(angle) * distance) + "px");
            spark.style.setProperty("--dy", (Math.sin(angle) * distance) + "px");
            bulb.appendChild(spark);
          }
          window.setTimeout(() => {
            bulb.classList.remove("is-burst");
            bulb.querySelectorAll(".mivix-spark").forEach(s => s.remove());
            colorIndex = Math.floor(Math.random() * colors.length);
            bulb.style.setProperty("--bulb", colors[colorIndex]);
          }, 700);
        });
        garland.appendChild(bulb);
      }
      nav.appendChild(garland);
    }

    document.querySelectorAll(".tool, .card, .pricing-panel, .download-card").forEach(surface => {
      if (!surface.querySelector(":scope > .mivix-frost")) {
        const frost = document.createElement("span");
        frost.className = "mivix-frost";
        frost.setAttribute("aria-hidden", "true");
        surface.appendChild(frost);
      }
    });
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})();
