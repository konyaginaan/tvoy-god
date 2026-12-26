(async () => {
  const say = t => { document.getElementById("tt").textContent = "Твой год"; document.getElementById("ts").textContent = t; };
  let k = location.hash.slice(1); try { if (k) localStorage.setItem("god-key", k); else k = localStorage.getItem("god-key") || ""; } catch (e) {}
  addEventListener("hashchange", () => location.reload());
  if (!k) return say("Открой ссылку целиком, вместе с хвостиком после #");
  say("Открываю…"); let key; const bytes = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
  const get = async n => { const r = await fetch("d/" + n); if (!r.ok) throw Error("net"); const b = new Uint8Array(await r.arrayBuffer()); return crypto.subtle.decrypt({ name: "AES-GCM", iv: b.subarray(0, 12) }, key, b.subarray(12)); };
  try { key = await crypto.subtle.importKey("raw", bytes(k), "AES-GCM", false, ["decrypt"]); window.YEAR = JSON.parse(new TextDecoder().decode(await get("index"))); }
  catch (e) { return say(e.message === "net" || e instanceof TypeError ? "Не загрузилось. Проверь интернет и обнови страницу" : "Ссылка неполная. Открой её целиком, вместе с хвостиком после #"); }
  const cache = {}, type = s => s.endsWith(".mp4") ? "video/mp4" : "image/jpeg";
  window.FILE = s => cache[s] = cache[s] || get(YEAR.files[s]).then(b => URL.createObjectURL(new Blob([b], { type: type(s) })), e => { delete cache[s]; throw e; });
  const s = document.createElement("script"); s.src = "game.js"; document.body.append(s);
})();
