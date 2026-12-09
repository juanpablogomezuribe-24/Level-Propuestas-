(() => {
  "use strict";
  const data = window.FSL_DATA || {};
  const nominations = Array.isArray(data.nominations) ? data.nominations : [];
  const $ = (id) => document.getElementById(id);
  const nameOf = (candidate) => typeof candidate === "string" ? candidate : String(candidate?.name || candidate?.nombre || candidate?.title || "");
  const namesOf = (nomination) => Array.isArray(nomination?.candidates) ? nomination.candidates.map(nameOf).filter(Boolean).slice(0, 3) : [];
  const role = (tag, className, content) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (content) element.textContent = content;
    return element;
  };
  const local = (path, extension) => {
    const acceptable = /^media\/[A-Za-z0-9_.-]+$/;
    if (typeof path !== "string" || !acceptable.test(path)) return "";
    if (extension && !extension.test(path)) return "";
    return path;
  };
  const linkToInstagram = (input) => {
    const raw = typeof input === "string" ? input : input?.instagram || input?.url;
    if (!raw) return "";
    try {
      const address = new URL(raw);
      return address.protocol === "https:" && /^(www\.)?instagram\.com$/.test(address.hostname) && /^\/(reel|reels|p)\/[\w-]+\/?$/.test(address.pathname) ? address.href : "";
    } catch (_) {
      return "";
    }
  };
  const imagePath = (path) => local(path, /\.(png|webp|jpe?g)$/i);
  const videoPath = (path) => local(path, /\.mp4$/i);
  const sponsored = (n) => imagePath(n?.image).replace(/nom-(\d\d)\.png$/, "sponsor-$1.webp");
  const visual = (path, alt, cls = "") => {
    const image = role("img",cls);
    image.src = path;
    image.alt = alt;
    image.width = 1600;
    image.height = 900;
    image.loading = "lazy";
    return image;
  };
  const dialog = $("media-dialog");
  const dialogTitle = $("dialog-title");
  const dialogContent = $("dialog-content");
  let priorFocus;
  const closeDialog = () => {
    if (typeof dialog.close === "function" && dialog.open) dialog.close();
    else {
      dialog.removeAttribute("open");
      dialogContent.replaceChildren();
      priorFocus?.focus();
    }
  };
  $("dialog-close").addEventListener("click", closeDialog);
  dialog.addEventListener("click", (event) => { if (event.target === dialog) closeDialog(); });
  dialog.addEventListener("close", () => {
    dialogContent.replaceChildren();
    priorFocus?.focus({ preventScroll: true });
  });
  const openDialog = (title, nodes) => {
    priorFocus = document.activeElement;
    dialogTitle.textContent = title;
    dialogContent.replaceChildren(...nodes);
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
  };
  const externalReel = (url) => {
    const a = role("a", "", "Ver publicación en Instagram");
    a.href = url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    return a;
  };
  const showVideo = ({ title, path, poster, instagram }) => {
    const nodes = [];
    if (path) {
      const video = role("video");
      video.src = path;
      if (poster) video.poster = poster;
      video.controls = true;
      video.playsInline = true;
      video.preload = "metadata";
      video.setAttribute("aria-label", title);
      const failure = role("p", "media-note", instagram ? "La copia de video no cargó. Puedes abrir la publicación en Instagram." : "El archivo aún no está disponible en esta versión.");
      failure.hidden = true;
      video.addEventListener("error", () => {
        video.hidden = true;
        failure.hidden = false;
      }, { once: true });
      nodes.push(video, failure);
    }
    if (instagram) nodes.push(externalReel(instagram));
    nodes.push(role("p", "media-note", "Cápsula de campaña · contenido creativo con IA."));
    openDialog(title, nodes);
  };

  const brandVideo = () => showVideo({title:"Así aparece tu marca: ejemplo con Juanito",path:"media/ejemplo-1.mp4",poster:"media/ejemplo-1.jpg"});
  const proSponsor = (nomination) => {
    openDialog("Así se ve tu marca en WhatsApp",[
      visual(sponsored(nomination),nomination.title + ": presentado por TU MARCA"),
      role("p","media-note","La franja dorada es parte de la imagen enviada por WhatsApp. Debajo aparecen los tres botones de votación.")
    ]);
  };
  $("sponsor-feature").addEventListener("click", () => proSponsor(nominations[0]));
  document.querySelectorAll("[data-brand-video]").forEach(b=>b.addEventListener("click",brandVideo));

  const countdown = $("countdown");
  const clipScreen = $("clip-screen");
  const clipInfo = $("clip-index");
  const clipTitle = $("clip-title");
  const clipList = [];
  const selectClip = (index, startPlaying = false) => {
    const clip = clipList[index];
    if (!clip) return;
    clipScreen.querySelector("video")?.pause();
    clipScreen.replaceChildren();
    const video = role("video");
    video.setAttribute("aria-label", clip.title);
    video.src = clip.path;
    video.poster = clip.poster;
    video.preload = "none";
    video.controls = true;
    video.playsInline = true;
    video.addEventListener("error", () => {
      video.hidden = true;
      clipScreen.append(role("p", "media-note", "Este video no cargó. Puedes elegir otro e intentarlo de nuevo."));
    }, {once:true});
    clipScreen.append(video);
    if (clip.instagram) clipScreen.append(externalReel(clip.instagram));
    clipInfo.textContent = String(index + 1).padStart(2, "0") + " / 08";
    clipTitle.textContent = clip.title;
    for (const item of clipList) item.button.setAttribute("aria-pressed", String(item === clip));
    if (startPlaying) video.play().catch(() => {});
  };
  for (let day = 8; day >= 1; day--) {
    const item = data.reels?.[day] || data.reels?.[`D-${day}`] || data.reels?.[`dia-${day}`];
    const dayTitle = day === 1 ? "Falta 1 día" : "Faltan " + day + " días";
    const poster = imagePath(data.posters?.[day]) || imagePath(item?.poster) || "media/dia-" + day + ".jpg";
    const button = role("button", "day");
    button.type = "button";
    button.setAttribute("aria-label", "Reproducir video: " + dayTitle);
    button.setAttribute("aria-pressed", "false");
    const still = role("img");
    still.alt = "";
    still.loading = "lazy";
    still.src = poster;
    still.addEventListener("error", () => still.remove(), { once: true });
    const play = role("span", "day-play", "▶");
    play.setAttribute("aria-hidden", "true");
    button.append(still, role("span", "day-day", String(day)), role("span", "day-label", day === 1 ? "día para votar" : "días para votar"), play);
    const index = clipList.length;
    clipList.push({button, title:dayTitle, poster, path: videoPath(item?.path || item?.src || item) || "media/dia-" + day + ".mp4", instagram: linkToInstagram(item)});
    button.addEventListener("click", () => {
      selectClip(index, true);
      if (matchMedia("(max-width:760px)").matches) clipScreen.scrollIntoView({block:"start",behavior:"instant"});
    });
    countdown.append(button);
  }
  selectClip(0);
  const launchPath = videoPath(data.launch?.path || data.launch?.src || data.launch);
  const launchInstagram = linkToInstagram(data.launch);
  const launchAvailable = launchPath || launchInstagram;
  const launchBox = role(launchAvailable ? "button" : "div", "status-card");
  const launchIcon = role("span", "status-icon", launchAvailable ? "▶" : "◷");
  launchIcon.setAttribute("aria-hidden", "true");
  const labelBlock = role("span");
  labelBlock.append(role("strong", "", launchAvailable ? "Ver el video de lanzamiento" : "Video de lanzamiento pendiente de carga"), role("small", "", launchAvailable ? "Presentación y apertura de votaciones" : "La votación se anuncia cuando salga el video."));
  launchBox.append(launchIcon, labelBlock);
  if (launchAvailable) {
    launchBox.type = "button";
    launchBox.addEventListener("click", () => showVideo({ title: "Video de lanzamiento", path: launchPath, poster: imagePath(data.launch?.poster), instagram: launchInstagram }));
  }
  $("launch-video").append(launchBox);

  const gallery = $("nominations");
  for (const nomination of nominations.slice(0, 8)) {
    const title = String(nomination.title || "Nominación");
    const names = namesOf(nomination);
    const path = imagePath(nomination.image);
    const button = role("button", "nom-card");
    button.type = "button";
    button.setAttribute("aria-label", `Ampliar nominación: ${title}`);
    const placeholder = role("span", "nom-image-fallback", "Arte pendiente");
    if (path) {
      const thumbnail = role("img");
      thumbnail.src = path;
      thumbnail.loading = "lazy";
      thumbnail.alt = `${title}${names.length ? ": " + names.join(", ") : ""}`;
      thumbnail.addEventListener("error", () => thumbnail.replaceWith(placeholder), { once: true });
      button.append(thumbnail);
    } else {
      button.append(placeholder);
    }
    const caption = role("span", "nom-caption");
    caption.append(role("strong", "", title), role("small", "", "Ver pieza"));
    button.append(caption);
    button.addEventListener("click", () => {
      const children = [];
      if (path) {
        const enlarged = role("img");
        enlarged.src = path;
        enlarged.alt = `${title}${names.length ? ": " + names.join(", ") : ""}`;
        enlarged.addEventListener("error", () => enlarged.replaceWith(role("p", "media-note", "No cargó la imagen de esta nominación.")), { once: true });
        children.push(enlarged);
      }
      if (nomination.subtitle) children.push(role("p", "media-note", String(nomination.subtitle)));
      if (names.length) children.push(role("p", "media-note", `Nominados: ${names.join(" · ")}`));
      children.push(role("p", "media-note", "Video de presentación con Juanito Pérez previsto."));
      openDialog(title, children);
    });
    gallery.append(button);
  }
  if (!nominations.length) gallery.append(role("p", "no-art", "La galería mostrará las ocho piezas con identidad 2026 al cargar los artes."));

  const phoneBody = $("phone-body");
  const announcer = $("phone-announcer");
  const example = nominations.find((nomination) => namesOf(nomination).length === 3);
  const exampleNames = example ? namesOf(example) : ["Opción A", "Opción B", "Opción C"];
  const chat = (copy, own = false, note = "") => {
    const bubble = role("div", own ? "chatbubble out" : "chatbubble", copy);
    if (note) bubble.append(role("small", "", note));
    return bubble;
  };
  const renderPhone = (selection = "", refocus = false) => {
    phoneBody.replaceChildren();
    if (!selection) {
      phoneBody.append(chat("¡Vota por tu favorito!"));
      const first = phoneBody.firstElementChild;
      first.append(role("small", "", example ? "Así verías una de las tarjetas de votación." : "Ejemplo ilustrativo de una categoría."));
      const asset = role("figure", "vote-asset");
      const path = sponsored(example);
      if (path) {
        const art = visual(path, "Tarjeta de votación: " + example.title + ". Franja dorada dentro de la imagen: presentado por TU MARCA.");
        art.addEventListener("error", () => art.remove(), { once: true });
        asset.append(art);
      }
      asset.append(role("figcaption", "vote-asset-name", example?.title || "Categoría ilustrativa"));
      const list = role("div", "vote-actions");
      list.setAttribute("aria-label", "Selecciona un candidato de demostración");
      for (const name of exampleNames) {
        const button = role("button", "vote-btn", name);
        button.type = "button";
        button.addEventListener("click", () => renderPhone(name, true));
        list.append(button);
      }
      phoneBody.append(asset, list);
      if (refocus) phoneBody.querySelector("button")?.focus({ preventScroll: true });
      announcer.textContent = refocus ? "Demostración reiniciada. Elige un candidato." : "";
      return;
    }
    phoneBody.append(chat(selection, true), chat("¡Gracias por participar!", false, "Tu selección fue parte de la demostración."));
    const close = role("div", "vote-asset");
    close.append(visual("media/sponsor-cierre.webp","Gracias por votar. Imagen de cierre presentada por TU MARCA."));
    phoneBody.append(close, chat("Aquí puede ir la imagen final del patrocinador.", false, "No se guardó ni se envió ningún voto."));
    const replay = role("button", "vote-btn vote-next", "Volver a probar");
    replay.type = "button";
    replay.addEventListener("click", () => renderPhone("", true));
    phoneBody.append(replay);
    if (refocus) replay.focus({ preventScroll: true });
    announcer.textContent = `Seleccionaste ${selection}. Visita el ejemplo de cierre. No se guardó ni se envió ningún voto.`;
  };
  renderPhone();

  const bySlug = Object.fromEntries(nominations.map(n=>[n.slug,n]));
  const packages = {
    bronce: {label:"Bronce", nominations:["luis-suarez","blessed"], videos:["luis-suarez"]},
    plata: {label:"Plata", nominations:["luis-suarez","blessed","el-segundon","titulos-falsos"], videos:["luis-suarez","blessed"]},
    oro: {label:"Oro", nominations:nominations.map(n=>n.slug), videos:["luis-suarez","blessed","el-segundon"], close:true}
  };
  function mockPair(nomination) {
    const pair = role("article","pack-pair");
    pair.append(role("h4","",nomination.title));
    const media = role("div","pack-pair-media");
    const a = role("button","pack-thumb");
    a.type = "button";
    a.append(visual(imagePath(nomination.image),"Arte para redes de " + nomination.title),role("span","","1. Arte que invita a votar"));
    a.addEventListener("click",()=>openDialog(nomination.title + ": arte para redes",[visual(imagePath(nomination.image),nomination.title),role("p","media-note","Esta pieza presenta los tres nominados e invita a ir al WhatsApp de Fútbol Sin Límite.")]));
    const b = role("button","pack-thumb pack-thumb-sponsored");
    b.type = "button";
    b.append(visual(sponsored(nomination),"Tarjeta de WhatsApp de " + nomination.title + ". Presentado por TU MARCA."), role("span","","2. Tarjeta con marca en WhatsApp"));
    b.addEventListener("click",()=>proSponsor(nomination));
    media.append(a,b);
    pair.append(media);
    return pair;
  }
  function renderPackage(selection) {
    const target = $("plan-focus");
    target.replaceChildren();
    const head = role("div","pack-head");
    head.append(role("p","focus-label","PAQUETE " + selection.label.toLocaleUpperCase("es-CO")),role("h3","","Estas son las piezas que vería tu marca"),role("p","","Ejemplo de selección con categorías reales. Por cada categoría mostramos el arte de redes y la imagen que recibe el votante con tu logo impreso."));
    const pairs = role("div","pack-pairs");
    for (const slug of selection.nominations) if (bySlug[slug]) pairs.append(mockPair(bySlug[slug]));
    const videoInfo = role("div","pack-video");
    const videoText = role("div");
    videoText.append(role("h4","","Video con Juanito Pérez"), role("p","","Video de nominación para invitar a votar. En la referencia, «Tu marca aquí» aparece en chaqueta y micrófono. Los videos finales se producen o editan con las categorías acordadas."));
    const list = role("ul");
    for (const slug of selection.videos) if (bySlug[slug]) list.append(role("li","",bySlug[slug].title));
    videoText.append(list);
    const watch = role("button","pack-demo", "Ver el video de referencia");
    watch.type = "button";
    watch.addEventListener("click", brandVideo);
    videoInfo.append(videoText,watch);
    target.append(head,pairs,videoInfo);
    if (selection.close) {
      const end = role("button","pack-close");
      end.type="button";
      end.append(visual("media/sponsor-cierre.webp","Gracias por votar: presentado por TU MARCA"),role("span","","Solo en Oro: tarjeta patrocinada al final de la votación."));
      end.addEventListener("click",()=>openDialog("Tarjeta patrocinada de cierre",[visual("media/sponsor-cierre.webp","Gracias por votar: presentado por TU MARCA")]));
      target.append(end);
    }
  }
  const plans = [...document.querySelectorAll("button[data-plan]")];
  for (const plan of plans) plan.addEventListener("click", () => {
    const selection = packages[plan.dataset.plan];
    if (!selection) return;
    for (const p of plans) {
      p.setAttribute("aria-pressed", String(p === plan));
      p.querySelector(".plan-select").textContent = p === plan ? "Paquete seleccionado" : "Ver paquete";
    }
    renderPackage(selection);
    if (matchMedia("(max-width:760px)").matches) $("plan-focus").scrollIntoView({block:"start",behavior:"instant"});
  });
  renderPackage(packages.plata);

  const journey = ["portada", "premios", "expectativa", "lanzamiento", "sostenimiento", "inversion"];
  const titles = {portada:"Portada",premios:"Los premios",expectativa:"Expectativa",lanzamiento:"Lanzamiento",sostenimiento:"Sostenimiento",inversion:"Inversión"};
  const chapterLinks = [...document.querySelectorAll("[data-chapter]")];
  const panels = journey.map($);
  const progress = document.querySelector(".guide-progress span");
  const guidePrev = $("guide-prev");
  const guideNext = $("guide-next");
  const guideCount = $("guide-count");
  let currentId = "";
  const resolve = () => journey.includes(location.hash.slice(1)) ? location.hash.slice(1) : "portada";
  const renderJourney = (id, focusHeading) => {
    if (id === currentId) return;
    const idx = journey.indexOf(id);
    closeDialog();
    for (const video of document.querySelectorAll("main video")) video.pause();
    document.documentElement.dataset.scene = id;
    for (const panel of panels) panel.hidden = panel.id !== id;
    for (const a of chapterLinks) {
      if (a.dataset.chapter === id) a.setAttribute("aria-current","step");
      else a.removeAttribute("aria-current");
    }
    progress.style.setProperty("--chapter-progress", (Math.max(0, idx) * 20) + "%");
    if (idx > 0) {
      const prev = journey[idx - 1], next = journey[idx + 1] || "portada";
      guidePrev.href = "#" + prev;
      guidePrev.textContent = idx === 1 ? "Volver a la portada" : "Anterior";
      guideNext.href = "#" + next;
      guideNext.textContent = idx === 5 ? "Volver al inicio" : "Siguiente: " + titles[next].toLowerCase();
      guideCount.textContent = String(idx).padStart(2,"0") + " / 05";
    }
    currentId = id;
    window.scrollTo({top:0,behavior:"instant"});
    if (focusHeading) {
      const focusTarget = id === "portada" ? document.querySelector(".cover-cta") : $(id).querySelector("h2");
      if (focusTarget) {
        if (id !== "portada") focusTarget.setAttribute("tabindex","-1");
        focusTarget.focus({preventScroll:true});
      }
    }
  };
  document.documentElement.classList.add("guided");
  document.addEventListener("click", (ev) => {
    if (ev.defaultPrevented || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
    const a = ev.target.closest?.("a[href^='#']");
    if (!a) return;
    const id = a.hash.slice(1);
    if (!journey.includes(id)) return;
    ev.preventDefault();
    if (currentId !== id) history.pushState(null, "", "#" + id);
    renderJourney(id, true);
  });
  window.addEventListener("popstate", () => renderJourney(resolve(), true));
  window.addEventListener("hashchange", () => renderJourney(resolve(), false));
  document.addEventListener("keydown", (event) => {
    if (dialog.open || event.ctrlKey || event.altKey || event.metaKey || event.shiftKey || event.target.closest?.("video,input,button,select,textarea,[contenteditable]")) return;
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    const target = journey[journey.indexOf(currentId) + step];
    if (step && target) {
      event.preventDefault();
      history.pushState(null,"","#"+target);
      renderJourney(target,true);
    }
  });
  renderJourney(resolve(),false);
})();
