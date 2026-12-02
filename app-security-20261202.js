/* Kadr — original application code. Third-party components retain their own licenses. */
const KADR_OFFICIAL_URL = "https://kadr.work.gd/";
const KADR_LOCAL = ["localhost","127.0.0.1","[::1]"].includes(location.hostname);
const KADR_OFFICIAL_ORIGIN = location.origin === new URL(KADR_OFFICIAL_URL).origin;
const KADR_LEGACY_ORIGIN = location.origin === "https://yellowliltecca.github.io" && location.pathname.startsWith("/kadr-video-editor/");
if (!KADR_LOCAL && !KADR_OFFICIAL_ORIGIN && !KADR_LEGACY_ORIGIN) {
  const notice=document.createElement("main");
  const heading=document.createElement("h1");heading.textContent="Официальная версия Кадра";
  const message=document.createElement("p");message.textContent="Эта копия редактора запущена вне официального адреса.";
  const link=document.createElement("a");link.href=KADR_OFFICIAL_URL;link.textContent="Открыть оригинальный редактор";
  notice.append(heading,message,link);document.body.replaceChildren(notice);
  throw new Error("Unsupported application origin");
}
      function isSticker() {
        return mode === "sticker";
      }
      const $ = (id) => document.getElementById(id),
        v = $("video");
      let speed = 1,
        mode = "compress",
        source = null,
        out = null,
        busy = false,
        stop = false;
      let shareFile = null;
      const titles = {
        compress: "Сжатие видео",
        circle: "Видеокружочек",
        gif: "GIF-анимация",
        sticker: "Видеостикер",
      };
      const hints = {
        compress:
          "Уменьшение разрешения и битрейта. Итоговый размер зависит от видео.",
        circle:
          "Квадратное MP4 (H.264, 640 × 640), до 60 секунд. Круг виден в предпросмотре. Обычный файл не является нативным видеосообщением Telegram.",
        gif: "GIF без звука, до 10 секунд.",
        sticker:
          "Исходное видео любой длительности. Готовый видеостикер: до 3 секунд, без звука, 512 px. Границы фрагмента автоматически ограничены.",
      };
      function show(id, on = true) {
        $(id).classList.toggle("hidden", !on);
        if (id === "download" && !on) {
          stickerDownloads.clear();shareFile=null;
          show("shareResult", false);
          if (out) {
            $("resultPreview").pause();
            $("resultPreview").removeAttribute("src");
            $("resultPreview").load();
            URL.revokeObjectURL(out);
            out = null;
            $("download").removeAttribute("href");
          }
          show("resultPreview", false);
          $("checks").textContent = "";
          $("retryDownload").classList.add("hidden");
        }
      }
      const gcd = (a, b) => (b ? gcd(b, a % b) : a);
      function aspectLabel(w, h) {
        if (!w || !h) return "";
        let d = gcd(w, h);
        return w / d + ":" + h / d;
      }
      function sourceArea(){return {x:0,y:0,width:v.videoWidth,height:v.videoHeight};}
      function outputRatio() {
        return ["circle", "sticker"].includes(mode)
          ? 1
          : $("ratio").value === "original"
            ? sourceArea().width / sourceArea().height
            : +$("ratio").value;
      }
      function cropGeometry(r) {
        const area=sourceArea();
        let sw=area.width, sh=area.height;
        if (sw / sh > r) sw = sh * r;
        else sh = sw / r;
        sw /= +$("zoom").value;
        sh /= +$("zoom").value;
        return {
          sw,
          sh,
          sx: area.x + ((area.width - sw) * (1 + +$("panX").value)) / 2,
          sy: area.y + ((area.height - sh) * (1 + +$("panY").value)) / 2,
        };
      }
      let retouchFrame, previewAnimation=0;
      function cleanFrame(){
        retouchFrame??=createLogoRetoucher();
        return retouchFrame(v,18);
      }
      function paintRetouch(){
        const layer=$("wmPreview");
        layer.hidden=!$("wmEnabled").checked||!source||v.readyState<2;
        if(layer.hidden||busy)return;
        const box=$("viewbox"),w=box.clientWidth,h=box.clientHeight;
        if(!w||!h)return;
        if(layer.width!==w||layer.height!==h){layer.width=w;layer.height=h;}
        layer.style.filter=effectFilter();
        const g=cropGeometry(outputRatio());
        const ctx=layer.getContext("2d",{willReadFrequently:true});
        ctx.drawImage(cleanFrame(),g.sx,g.sy,g.sw,g.sh,0,0,w,h);
      }
      function previewTick(){
        cancelAnimationFrame(previewAnimation);
        paintRetouch();
        if(!busy&&!v.paused&&!v.ended&&$("wmEnabled").checked)
          previewAnimation=requestAnimationFrame(previewTick);
      }
      for(const event of ["loadeddata","seeked","play","pause"])v.addEventListener(event,previewTick);
      function applyLayout() {
        const stage = $("stage"),
          box = $("viewbox");
        if (!source || !v.videoWidth || !v.videoHeight) {
          stage.classList.add("is-empty");
          if (!stage.classList.contains("is-loading")) show("viewbox", false);
          return;
        }
        stage.classList.remove("is-empty");
        show("viewbox");
        let r = outputRatio(),
          maxW = Math.max(
            1,
            stage.parentElement.clientWidth -
              2 *
                parseFloat(getComputedStyle(stage.parentElement).paddingLeft) -
              16,
          ),
          maxH = Math.max(160, Math.min(460, innerHeight * 0.46));
        let w = Math.min(maxW, maxH * r),
          h = w / r;
        box.style.width = w + "px";
        box.style.height = h + "px";
        box.classList.toggle("round", mode === "circle");
        let g = cropGeometry(r),
          scale = w / g.sw;
        Object.assign(v.style, {
          width: v.videoWidth * scale + "px",
          height: v.videoHeight * scale + "px",
          left: -g.sx * scale + "px",
          top: -g.sy * scale + "px",
        });
        $("panX").disabled = busy || sourceArea().width - g.sw < 0.01;
        $("panY").disabled = busy || sourceArea().height - g.sh < 0.01;
        box.style.setProperty("--caption-size", Math.max(10, w * 0.055) + "px");
        stage.style.setProperty("--strip-height", "64px");previewTick();
        $("meta").textContent =
          `${v.videoWidth} × ${v.videoHeight} · ${aspectLabel(v.videoWidth, v.videoHeight)} · ${(window.currentFileSize / 1048576).toFixed(1)} МБ`;
      }
      function update() {
        $("heading").textContent = titles[mode];
        $("hint").textContent = hints[mode];
        v.className =
          (source ? "" : "hidden ") +
          (mode === "circle" ? "circle" : isSticker() ? "square" : "");
        show(
          "qualityLine",
          !["circle", "sticker", "gif"].includes(mode),
        );
        show("soundLine", !["gif", "sticker"].includes(mode));
        if (
          source &&
          Number.isFinite(v.duration) &&
          !(+$("end").value > +$("start").value)
        ) {
          $("end").value = String(v.duration);
        }
        if (source && Number.isFinite(v.duration)) constrain();
        applyLayout();
        show("download", false);
        sync();
        formatMode();
      }
      document.querySelectorAll(".tool").forEach(
        (b) =>
          (b.onclick = () => {
            if (busy || importController) return;
            document
              .querySelectorAll(".tool")
              .forEach((x) => x.classList.toggle("active", x === b));
            mode = b.dataset.mode;
            document
              .querySelectorAll(".tool")
              .forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
            update();
          }),
      );
      $("choose").onclick = $("replace").onclick = () => $("file").click();
      let importController, stickerController, outroProbe=null;
      let mediaURL=null, retryFile=null;
      function releaseMedia(){
        const old=mediaURL;
        mediaURL=null;source=null;
        v.pause();
        v.removeAttribute("src");
        v.load();
        if(old)URL.revokeObjectURL(old);
      }
      function bounded(task,signal,ms,message){
        return new Promise((resolve,reject)=>{
          if(signal.aborted){reject(signal.reason);return;}
          let done=false;
          const finish=(error,value)=>{
            if(done)return;done=true;
            clearTimeout(timer);
            signal.removeEventListener("abort",cancel);
            error?reject(error):resolve(value);
          };
          const cancel=()=>finish(signal.reason||Error("Загрузка отменена"));
          const timer=setTimeout(()=>finish(Error(message)),ms);
          signal.addEventListener("abort",cancel,{once:true});
          Promise.resolve().then(task).then(value=>finish(null,value),finish);
        });
      }
      function openVideo(blob,signal,retry=false){
        signal.throwIfAborted();
        releaseMedia();
        const url=URL.createObjectURL(blob);
        mediaURL=url;
        const stage=$("stage");
        stage.classList.add("is-empty","is-loading");
        show("viewbox");show("video");
        v.setAttribute("playsinline","");
        v.setAttribute("webkit-playsinline","");
        return new Promise((resolve,reject)=>{
          let done=false, nudged=false;
          const wasMuted=v.muted;
          const events=["loadedmetadata","loadeddata","canplay","durationchange","seeked","progress"];
          const finish=error=>{
            if(done)return;done=true;
            clearTimeout(timer);clearInterval(poll);
            for(const event of events)v.removeEventListener(event,check);
            v.removeEventListener("error",failed);
            signal.removeEventListener("abort",cancel);
            if(mediaURL===url){
              v.pause();v.muted=wasMuted;
              if(error)releaseMedia();
            }
            error?reject(error):resolve(url);
          };
          const check=()=>{
            if(done||mediaURL!==url||v.src!==url)return;
            if(v.readyState>=1&&v.videoWidth&&v.videoHeight){
              if(Number.isFinite(v.duration)&&v.duration>0&&v.readyState>=2){
                finish();return;
              }
              // Some iOS WebViews need a playback request to decode a first frame.
              if(retry&&!nudged&&v.readyState<2){
                nudged=true;v.muted=true;
                try{const p=v.play();if(p)p.catch(()=>{});}catch{}
              }
            }
          };
          const failed=()=>{
            if(mediaURL===url&&v.src===url&&v.error)
              finish(Error("Браузер не смог открыть видеодорожку."));
          };
          const cancel=()=>finish(signal.reason||Error("Загрузка отменена"));
          const timer=setTimeout(()=>{
            if(v.readyState>=1&&v.videoWidth&&!Number.isFinite(v.duration))
              finish(Error("Нет длительности видео."));
            else finish(Error("Видео не ответило вовремя."));
          },retry?12000:7000);
          const poll=setInterval(check,120);
          signal.addEventListener("abort",cancel,{once:true});
          for(const event of events)v.addEventListener(event,check);
          v.addEventListener("error",failed);
          try{v.preload="auto";v.src=url;v.load();check();}
          catch(error){finish(error);}
        });
      }
      async function openWithRetry(blob,signal,report){
        try{return await openVideo(blob,signal);}
        catch(error){
          signal.throwIfAborted();
          if(error.message==="Нет длительности видео.")throw error;
          report("Повторно открываем видео…");
          await bounded(()=>new Promise(resolve=>setTimeout(resolve,200)),signal,1000,"Загрузка прервана.");
          return openVideo(blob,signal,true);
        }
      }
      async function importCodec(job,signal){
        const controller=new AbortController();
        const cancel=()=>controller.abort(signal.reason);
        signal.throwIfAborted();
        signal.addEventListener("abort",cancel,{once:true});
        const timer=setTimeout(()=>controller.abort(Error("Подготовка видео заняла слишком много времени.")),120000);
        try{return await runMediaCodec(job,controller.signal);}
        finally{clearTimeout(timer);signal.removeEventListener("abort",cancel);}
      }
      async function load(f){
        if(!f||busy)return;
        importController?.abort();
        const controller=new AbortController(),signal=controller.signal;
        importController=controller;retryFile=f;
        const report=text=>{if(importController===controller)$("importStatus").textContent=text;};
        try{
          clearSource();
          show("retryImport",false);show("cancelImport");
          report("Открываем файл…");
          if(!f.size)throw Error("Файл пуст.");
          const maxBytes=(isAppleMobile()||matchMedia("(max-width:700px)").matches?128:256)*1024*1024;
          if(f.size>maxBytes)throw Error("Файл слишком большой для безопасной обработки в браузере (до "+(maxBytes/1048576)+" МБ).");
          const head=new Uint8Array(await bounded(()=>f.slice(0,4).arrayBuffer(),signal,20000,"Файл не удалось прочитать. Проверьте, что он скачан на устройство."));
          signal.throwIfAborted();
          const ebml=head[0]===0x1a&&head[1]===0x45&&head[2]===0xdf&&head[3]===0xa3;
          const webm=ebml||/webm|matroska/i.test(f.type)||/\.(webm|mkv)$/i.test(f.name);
          if(!webm&&!/^video\/[a-z0-9.+-]+$/i.test(f.type)&&!/\.(mp4|mov|m4v|avi|3gp)$/i.test(f.name))
            throw Error("Выберите видеофайл, например WebM или MP4.");
          let playable=webm&&!/matroska/i.test(f.type)?f.slice(0,f.size,"video/webm"):f;
          // Normalize generic MIME types returned by the iOS file picker.
          if(!webm&&(!f.type||f.type==="application/octet-stream")){
            const type=/\.mov$/i.test(f.name)?"video/quicktime":/\.m4v$/i.test(f.name)?"video/x-m4v":/\.mp4$/i.test(f.name)?"video/mp4":"";
            if(type)playable=f.slice(0,f.size,type);
          }
          let readyURL;
          try{readyURL=await openWithRetry(playable,signal,report);}
          catch(nativeError){
            signal.throwIfAborted();
            if(!webm)throw nativeError;
            if(nativeError.message==="Нет длительности видео."){
              report("Восстанавливаем длительность WebM на устройстве…");
              try{
                const bytes=await importCodec({kind:"remux",file:f},signal);
                playable=new Blob([bytes],{type:"video/webm"});
                readyURL=await openWithRetry(playable,signal,report);
              }catch{signal.throwIfAborted();playable=null;}
            }else playable=null;
            if(!playable){
              report("Готовим WebM для этого браузера…");
              const bytes=await importCodec({kind:"convert",file:f},signal);
              playable=new Blob([bytes],{type:"video/mp4"});
              readyURL=await openWithRetry(playable,signal,report);
            }
          }
          signal.throwIfAborted();
          if(importController!==controller||mediaURL!==readyURL)throw Error("Загрузка прервана.");
          if(v.videoWidth>4096||v.videoHeight>4096||v.videoWidth*v.videoHeight>4096*2160)throw Error("Разрешение слишком велико. Выберите видео до 4K.");
          source=readyURL;
          window.currentFileSize=f.size;
          $("start").value=0;$("end").value=v.duration;
          $("start").max=$("end").max=$("seek").max=v.duration;
          $("duration").textContent=v.duration.toFixed(1)+" сек";
          $("stage").classList.remove("is-loading");
          show("empty",false);show("outroTools");show("settings");show("replace");
          $("export").disabled=false;$("wmOutro").disabled=false;
          report("");update();v.playbackRate=speed;
          retryFile=null;
          thumbnails(playable);
          // The optional outro scan runs only on request, not during import.
        }catch(error){
          if(importController!==controller||signal.aborted)return;
          clearSource();report((error.message||"Не удалось открыть файл.")+" Можно повторить без обновления страницы.");
          show("retryImport");
        }finally{
          if(importController===controller){
            importController=null;
            show("cancelImport",false);
            $("stage").classList.remove("is-loading");
          }
        }
      }
      $("retryImport").onclick=()=>{if(retryFile&&!busy)load(retryFile);};
      $("cancelImport").onclick=()=>{
        importController?.abort();importController=null;
        clearSource();show("cancelImport",false);
        show("retryImport",!!retryFile);
        $("importStatus").textContent="Загрузка отменена.";
      };
      function resetWatermark(){ $("wmEnabled").checked=false; }
      function clearSource() {
        outroProbe=null;show("outroTools",false);$("wmStatus").textContent="";$("wmOutro").disabled=true;
        releaseMedia();
        $("stage").classList.remove("is-loading");
        v.classList.add("hidden");
        cancelAnimationFrame(previewAnimation);
        $("wmPreview").hidden=true;
        thumbController?.abort();
        thumbGeneration++;
        $("frames").replaceChildren();
        $("export").disabled = true;
        show("replace", false);
        show("settings", false);
        show("empty");
        show("download", false);
        $("resultInfo").textContent = "Выберите видео";
        applyLayout();
      }
      $("chooseAny").onclick=()=>$("anyFile").click();
      $("anyFile").onchange=$("file").onchange = (e) => {
        const file = e.target.files[0];
        e.target.value = "";
        load(file);
      };
      $("stage").ondragover = (e) => e.preventDefault();
      $("stage").ondrop = (e) => {
        e.preventDefault();
        load(e.dataTransfer.files[0]);
      };
      $("seek").oninput = (e) => {
        if (!busy) v.currentTime = +e.target.value;
      };
      v.ontimeupdate = () => {
        if(!source)return;
        $("seek").value = v.currentTime;
        sync();
        if (!busy && !v.paused && v.currentTime >= +$("end").value) {
          if ($("loopPreview").checked) {
            v.currentTime = +$("start").value;
          } else v.pause();
        }
      };
      v.onplay = () => {
        if(!source)return;
        if (
          !busy &&
          (v.currentTime < +$("start").value ||
            v.currentTime >= +$("end").value)
        )
          v.currentTime = +$("start").value;
      };
      $("start").onchange = () => edit("start");
      $("end").onchange = () => edit("end");
      $("cancel").onclick = () => {
        stop = true;stickerController?.abort(Error("Обработка отменена"));
      };
      // GIF encoder: fixed 3-3-2 RGB palette, clear codes keep LZW at nine bits.
      let audioContext, audioSource;
      async function prepareAudio() {
        const Engine = window.AudioContext || window.webkitAudioContext;
        if (!Engine) throw Error("Для этого браузера выключите звук экспорта.");
        if (!audioContext) {
          audioContext = new Engine();
          audioSource = audioContext.createMediaElementSource(v);
          audioSource.connect(audioContext.destination);
        }
        await audioContext.resume();
        const output = audioContext.createMediaStreamDestination();
        audioSource.connect(output);
        return output;
      }
      function gifEncoder(w, h, delay) {
        let a = [];
        const parts = [];
        const byte = (...x) => a.push(...x),
          word = (x) => byte(x & 255, x >> 8),
          str = (s) => byte(...Array.from(s, (c) => c.charCodeAt(0)));
        str("GIF89a");
        word(w);
        word(h);
        byte(247, 0, 0);
        for (let i = 0; i < 256; i++)
          byte(
            Math.round(((i >> 5) * 255) / 7),
            Math.round((((i >> 2) & 7) * 255) / 7),
            (i & 3) * 85,
          );
        byte(33, 255, 11);
        str("NETSCAPE2.0");
        byte(3, 1, 0, 0, 0);
        return {
          addFrame(pixels) {
            byte(33, 249, 4, 0);
            word(delay);
            byte(0, 0, 44);
            word(0);
            word(0);
            word(w);
            word(h);
            byte(0, 8);
            let packed = [],
              buf = 0,
              bits = 0;
            function code(c) {
              buf |= c << bits;
              bits += 9;
              while (bits >= 8) {
                packed.push(buf & 255);
                buf >>= 8;
                bits -= 8;
              }
            }
            for (let i = 0; i < pixels.length; i += 4) {
              if ((i / 4) % 200 === 0) code(256);
              code(
                (pixels[i] & 224) |
                  ((pixels[i + 1] & 224) >> 3) |
                  (pixels[i + 2] >> 6),
              );
            }
            code(257);
            if (bits) packed.push(buf & 255);
            for (let i = 0; i < packed.length; i += 255) {
              let b = packed.slice(i, i + 255);
              byte(b.length, ...b);
            }
            byte(0);
            parts.push(Uint8Array.from(a));
            a = [];
          },
          finish() {
            parts.push(Uint8Array.of(59));
            return new Blob(parts, { type: "image/gif" });
          },
        };
      }
      const seekTo = (t) =>
        new Promise((res, rej) => {
          if (Math.abs(v.currentTime - t) < 0.001 && v.readyState >= 2)
            return res();
          let timer = setTimeout(() => {
            v.removeEventListener("seeked", done);
            rej(Error("Не удалось перемотать видео"));
          }, 5000);
          function done() {
            clearTimeout(timer);
            res();
          }
          v.addEventListener("seeked", done, { once: true });
          v.currentTime = t;
        });
      async function smartSticker(a,b,c,draw){
        stickerController=new AbortController();
        try {
          if(c.captureStream && window.MediaRecorder?.isTypeSupported?.("video/webm;codecs=vp9")){
            try{
                const recorded=await recordSticker(a,b,c,draw);
                $("status").textContent="Записываем длительность WebM…";
                const bytes=await runMediaCodec({kind:"finish-sticker",file:recorded},stickerController.signal);
                if(bytes.byteLength<=Number($("targetKB").value)*1000){
                  $("sizeMeter").value=bytes.byteLength;
                  $("sizeInfo").textContent="Готово: "+(bytes.byteLength/1000).toFixed(1)+" КБ";
                  return new Blob([bytes],{type:"video/webm"});
                }
              }
            catch(error){if(stop)throw error;}
          }
          return await encodeStickerLocally(a,b,c,draw,stickerController.signal);
        }finally{stickerController=null;}
      }
      async function recordSticker(a, b, c, draw) {
        const type = "video/webm;codecs=vp9";
        const cap = Number($("targetKB").value) * 1000,
          seconds = (b - a) / speed;
        const target = cap * 0.96;
        let low = 0,
          high = 0,
          best = null,
          bestRate = 0;
        let rate = Math.min(
          12000000,
          Math.max(8000, Math.floor((target * 8) / seconds)),
        );
        $("sizeMeter").max = cap;
        $("sizeMeter").value = 0;
        for (let attempt = 1; attempt <= 7; attempt++) {
          if (stop) throw Error("Обработка отменена");
          v.pause();
          await seekTo(a);
          draw();
          const st = c.captureStream(30);
          let r;
          let chunks = [];
          try {
            r = new MediaRecorder(st, {
              mimeType: type,
              videoBitsPerSecond: rate,
            });
            const finished = new Promise((resolve, reject) => {
              r.ondataavailable = (e) => {
                if (e.data.size) chunks.push(e.data);
              };
              r.onstop = () =>
                resolve(new Blob(chunks, { type: "video/webm" }));
              r.onerror = (e) => reject(e.error || Error("Ошибка VP9"));
            });
            v.playbackRate = speed;
            await v.play();
            r.start();
            await new Promise((resolve) => {
              const started = performance.now();
              function tick() {
                if (
                  stop ||
                  v.currentTime >= b ||
                  v.ended ||
                  performance.now() - started >= seconds * 1000
                ) {
                  v.pause();
                  resolve();
                  return;
                }
                draw();
                $("progress").value = Math.min(
                  98,
                  ((attempt -
                    1 +
                    Math.max(0, Math.min(1, (v.currentTime - a) / (b - a)))) /
                    7) *
                    100,
                );
                $("status").textContent =
                  "Подбор качества · проход " + attempt + "/7";
                requestAnimationFrame(tick);
              }
              tick();
            });
            r.stop();
            const blob = await finished;
            if (stop) throw Error("Обработка отменена");
            if (!blob.size) throw Error("Получен пустой файл");
            $("sizeMeter").value = Math.min(cap, blob.size);
            $("sizeInfo").textContent =
              (blob.size / 1000).toFixed(1) +
              " / " +
              cap / 1000 +
              " КБ · проход " +
              attempt;
            if (blob.size <= cap) {
              if (rate > bestRate) {
                best = blob;
                bestRate = rate;
              }
              low = Math.max(low, rate);
              if (blob.size >= target || rate >= 12000000) break;
            } else high = high ? Math.min(high, rate) : rate;
            let next = high
              ? Math.floor((low + high) / 2)
              : Math.floor(
                  rate * Math.min(3, Math.max(1.25, target / blob.size)),
                );
            if (!low && high)
              next = Math.floor(
                rate * Math.max(0.2, Math.min(0.8, target / blob.size)),
              );
            next = Math.max(1000, Math.min(12000000, next));
            if (next === rate || (best && high && high - low < 5000)) break;
            rate = next;
          } finally {
            v.pause();
            if (r && r.state !== "inactive") r.stop();
            st.getTracks().forEach((t) => t.stop());
          }
        }
        if (!best || best.size > cap)
          throw Error(
            "Не удалось уложиться в лимит. Выберите более короткий фрагмент.",
          );
        $("sizeMeter").value = best.size;
        $("sizeInfo").textContent =
          "Готово: " +
          (best.size / 1000).toFixed(1) +
          " / " +
          cap / 1000 +
          " КБ";
        return best;
      }
      async function inspectCircle(blob) {
        $("status").textContent = "Проверка MP4…";
        let bytes = new Uint8Array(await blob.slice(0, 32).arrayBuffer());
        if (String.fromCharCode(...bytes.slice(4, 8)) !== "ftyp")
          throw Error("Файл не является MP4.");
        let url = URL.createObjectURL(blob),
          test = document.createElement("video");
        test.preload = "metadata";
        try {
          await new Promise((ok, no) => {
            let timer = setTimeout(
              () => no(Error("Не удалось проверить готовое видео")),
              8000,
            );
            test.onloadedmetadata = () => {
              clearTimeout(timer);
              ok();
            };
            test.onerror = () => {
              clearTimeout(timer);
              no(Error("Готовое видео не воспроизводится"));
            };
            test.src = url;
          });
          if (test.videoWidth !== 640 || test.videoHeight !== 640)
            throw Error("Неверное разрешение кружочка");
          if (
            !Number.isFinite(test.duration) ||
            test.duration <= 0 ||
            test.duration > 60
          )
            throw Error(
              "Длительность MP4 вне допустимого диапазона. Немного сократите фрагмент и повторите.",
            );
          if (blob.size > 20000000)
            throw Error(
              "Файл больше 20 МБ. Сократите фрагмент.",
            );
          return (
            "MP4 · 640 × 640 · " +
            test.duration.toFixed(2) +
            " сек. · проверено воспроизведение метаданных"
          );
        } finally {
          test.removeAttribute("src");
          test.load();
          URL.revokeObjectURL(url);
        }
      }
      $("export").onclick = async () => {
        if (busy || !source) return;
        let a = +$("start").value,
          b = +$("end").value;
        if (!(a >= 0 && b > a && b <= v.duration + 0.02)) {
          alert("Проверьте начало и конец фрагмента.");
          return;
        }
        b = Math.min(b, v.duration);
        let limit =
          mode === "gif"
            ? 10
            : isSticker()
              ? 3
              : mode === "circle"
                ? 60
                : Infinity;
        if (!Number.isFinite(speed)||speed<=0||!Number.isFinite((b-a)/speed))return;
        if ((b - a) / speed > limit + 0.001) {
          alert("Максимальная длительность: " + limit + " сек.");
          return;
        }
        busy = true;
        stop = false;
        openExport();
        v.pause();
        v.controls = false;
        document
          .querySelectorAll("input,select")
          .forEach((x) => (x.disabled = true));
        $("export").disabled = true;
        show("cancel");
        show("progress");
        show("download", false);
        $("progress").value = 0;
        $("status").textContent = "Подготовка…";
        let stream,
          rec,
          audioOutput,
          wasMuted = v.muted;
        try {
          if (!$("sound").checked || isSticker()) v.muted = true;
          if ($("sound").checked && !isSticker() && mode !== "gif") {
            audioOutput = await prepareAudio();
          }
          let c = document.createElement("canvas"),
            ctx = c.getContext("2d", { willReadFrequently: mode === "gif" }),
            square = ["circle", "sticker"].includes(mode),
            max =
              mode === "circle"
                ? 640
                  : isSticker()
                    ? 512
                    : mode === "gif"
                      ? 240
                      : +$("quality").value,
            area = sourceArea(), scale = Math.min(1, max / Math.max(area.width, area.height));
          c.width = square
            ? max
            : Math.max(2, Math.floor((area.width * scale) / 2) * 2);
          c.height = square
            ? max
            : Math.max(2, Math.floor((area.height * scale) / 2) * 2);
          if (!square && $("ratio").value !== "original") {
            let r = +$("ratio").value;
            c.width = Math.max(2, Math.floor(Math.min(max, max * r) / 2) * 2);
            c.height = Math.max(2, Math.floor(c.width / r / 2) * 2);
          }
          const captionFont = getComputedStyle(document.body).fontFamily;
          function draw() {
            const { sw, sh, sx, sy } = cropGeometry(c.width / c.height);
            ctx.filter = effectFilter();
            ctx.drawImage($("wmEnabled").checked?cleanFrame():v, sx, sy, sw, sh, 0, 0, c.width, c.height);
            ctx.filter = "none";
            let txt = $("captionText").value.trim();
            if (txt) {
              ctx.font = `400 ${Math.max(10, c.width * 0.055)}px ${captionFont}`;
              ctx.textAlign = "center";
              ctx.textBaseline = "middle";
              ctx.lineWidth = Math.max(1, c.width * 0.004);
              ctx.strokeStyle = "#000";
              ctx.fillStyle = "#fff";
              ctx.strokeText(txt, c.width / 2, c.height * 0.85, c.width * 0.9);
              ctx.fillText(txt, c.width / 2, c.height * 0.85, c.width * 0.9);
            }
          }
          let blob, ext;
          if (isSticker()) {
            blob = await smartSticker(a, b, c, draw);
            ext = "webm";
          } else if (mode === "gif") {
            let encoder = gifEncoder(c.width, c.height, 13),
              count = Math.max(1, Math.ceil(((b - a) / speed) * 8));
            for (let i = 0; i < count; i++) {
              if (stop) throw Error("Обработка отменена");
              await seekTo(Math.min(b - 0.001, a + (i * speed) / 8));
              draw();
              encoder.addFrame(ctx.getImageData(0, 0, c.width, c.height).data);
              $("progress").value = (100 * (i + 1)) / count;
              $("status").textContent = "Создание GIF…";
            }
            blob = encoder.finish();
            ext = "gif";
          } else {
            if (!window.MediaRecorder || !c.captureStream)
              throw Error(
                "Экспорт не поддерживается этим браузером. Попробуйте Chrome на ПК.",
              );
            let types =
              mode === "circle"
                ? $("sound").checked
                  ? [
                      "video/mp4;codecs=avc1.42001f,mp4a.40.2",
                      "video/mp4;codecs=avc1,mp4a.40.2",
                      "video/mp4;codecs=avc1,mp4a",
                    ]
                  : ["video/mp4;codecs=avc1.42001f", "video/mp4;codecs=avc1"]
                : [...($("sound").checked ? ["video/mp4;codecs=avc1,mp4a.40.2"] : ["video/mp4;codecs=avc1"]), "video/mp4", "video/webm;codecs=vp9,opus", "video/webm"];
            let chosen = $("format").value;
            let type = types.find(
              (t) =>
                (chosen === "auto" || isSticker() || t.includes(chosen)) &&
                MediaRecorder.isTypeSupported(t),
            );
            if (!type)
              throw Error(
                mode === "circle"
                  ? "Этот браузер не поддерживает запись MP4 H.264 с выбранным звуком. Попробуйте актуальный Chrome или Edge либо отключите звук."
                  : "Браузер не поддерживает нужный формат экспорта.",
              );
            await seekTo(a);
            draw();
            stream = c.captureStream(30);
            if (audioOutput) {
              v.muted = false;
              audioOutput.stream
                .getAudioTracks()
                .forEach((track) => stream.addTrack(track));
            }
            rec = new MediaRecorder(stream, {
              mimeType: type,
              videoBitsPerSecond: isSticker()
                ? 450000
                : mode === "compress"
                  ? 600000
                  : 1800000,
            });
            let chunks = [];
            let result = new Promise((res, rej) => {
              rec.ondataavailable = (e) => {
                if (e.data.size) chunks.push(e.data);
              };
              rec.onstop = () => res(new Blob(chunks, { type }));
              rec.onerror = (e) => rej(e.error || Error("Ошибка кодирования"));
            });
            v.playbackRate = speed;
            await v.play();
            rec.start(100);
            await new Promise((resolve, reject) => {
              let last = v.currentTime,
                lastChange = performance.now();
              function tick() {
                if (stop || v.currentTime >= b || v.ended) {
                  v.pause();
                  resolve();
                  return;
                }
                if (v.currentTime !== last) {
                  last = v.currentTime;
                  lastChange = performance.now();
                }
                if (performance.now() - lastChange > 8000) {
                  reject(
                    Error(
                      "Воспроизведение остановилось. Повторите экспорт в активной вкладке.",
                    ),
                  );
                  return;
                }
                draw();
                $("progress").value = Math.min(
                  99,
                  (100 * (v.currentTime - a)) / (b - a),
                );
                $("status").textContent =
                  "Кодирование " +
                  (mode === "circle" ? "MP4 · " : "") +
                  Math.round($("progress").value) +
                  "%";
                setTimeout(tick, 16);
              }
              tick();
            });
            rec.stop();
            blob = await result;
            if (stop) throw Error("Обработка отменена");
            ext = type.includes("mp4") ? "mp4" : "webm";
          }
          if (!blob.size) throw Error("Получен пустой файл");
          if (mode === "circle") {
            const info = await inspectCircle(blob);
            $("checks").textContent = info;
          }
          if (isSticker() && blob.size > Number($("targetKB").value) * 1000)
            throw Error("Файл превышает лимит");
          if (out) URL.revokeObjectURL(out);
          const filename = "kadr-" + mode + "." + ext;
          const file = new File([blob], filename, {type: blob.type.split(";")[0]});
          const namedURL=isSticker()?await stickerDownloads.prepare(file):null;
          const appleSticker=isAppleMobile()&&isSticker();
          out = URL.createObjectURL(file);
          $("download").href = namedURL || out;
          if(namedURL)$("download").removeAttribute("download");else $("download").download=filename;
          $("download").textContent =
            "Скачать " +
            ext.toUpperCase() +
            " · " +
            (blob.size / 1000).toFixed(1) +
            " КБ";
          if(appleSticker&&canShareFile(file))$("download").classList.add("hidden");
          else show("download");
          if(canShareFile(file)){
            shareFile=file;
            $("shareResult").textContent=appleSticker?"Сохранить WebM в «Файлы»":"Поделиться файлом";
            show("shareResult");
          }
          if (ext !== "gif") {
            $("resultPreview").src = out;
            $("resultPreview").classList.toggle(
              "circleResult",
              mode === "circle",
            );
            show("resultPreview");
          } else show("resultPreview", false);
          $("checks").textContent =
            mode === "circle"
              ? $("checks").textContent +
                " · " +
                (blob.size / 1000).toFixed(1) +
                " КБ"
              : isSticker()
                ? `Проверен размер: ${(blob.size / 1000).toFixed(1)} / ${$("targetKB").value} КБ. Настройки: ${c.width} × ${c.height}, VP9, без звука, до 30 FPS. Длительность и FPS контейнера отдельно не измерены.`
                : `Результат: ${(blob.size / 1000).toFixed(1)} КБ`;
          $("status").textContent = isSticker()
            ? "Готово! Размер в пределах выбранного лимита."
            : "Готово!";
          $("progress").value = 100;
          $("exportTitle").textContent = "Видео готово";
          const manualSave = appleSticker || isSticker() && (navigator.maxTouchPoints > 0 || matchMedia("(pointer: coarse)").matches);
          $("exportSteps").textContent = appleSticker&&shareFile ? "Выберите «Сохранить в Файлы» в меню iPhone. Имя файла: "+filename+"." : manualSave ? "Нажмите «Скачать WEBM», чтобы сохранить "+filename+"." : "✓ Кодирование завершено · запускаем скачивание";
          $("percent").textContent = "100%";
          show("retryDownload");
          if (!manualSave) $("download").click();
        } catch (e) {
          $("status").textContent = e.message || "Ошибка обработки";
          $("exportSteps").textContent = stop
            ? "Можно изменить настройки и повторить экспорт."
            : "Проверьте настройки и повторите экспорт.";
          $("exportTitle").textContent = stop
            ? "Экспорт отменён"
            : "Ошибка экспорта";
        } finally {
          v.pause();
          if (rec && rec.state !== "inactive") rec.stop();
          if (stream) stream.getTracks().forEach((t) => t.stop());
          if (audioOutput) audioSource.disconnect(audioOutput);
          v.muted = wasMuted;
          v.controls = false;
          busy = false;
          $("closeExport").disabled = false;
          document
            .querySelectorAll("input,select")
            .forEach((x) => (x.disabled = false));
          $("export").disabled = false;
          show("cancel", false);
          formatMode();
          constrain();
          applyLayout();
        }
      };
      update();

      function time(t) {
        return (
          Math.floor(t / 60) +
          ":" +
          String(Math.floor(t % 60)).padStart(2, "0") +
          "." +
          String(Math.floor((t % 1) * 100)).padStart(2, "0")
        );
      }
      function sync() {
        if (!source || !Number.isFinite(v.duration)) return;
        let d = v.duration,
          a = Math.max(0, Math.min(d, +$("start").value)),
          b = Math.max(a, Math.min(d, +$("end").value));
        let l = (100 * a) / d,
          r = (100 * b) / d;
        for (let [id, x] of [
          ["left", l],
          ["right", r],
          ["playhead", (100 * v.currentTime) / d],
        ])
          $(id).style.left = x + "%";
        $("strip").classList.toggle("narrow", (r-l)*$("strip").clientWidth/100<64);
        $("selection").style.left = l + "%";
        $("selection").style.width = r - l + "%";
        $("shadeL").style.left = 0;
        $("shadeL").style.width = l + "%";
        $("shadeR").style.left = r + "%";
        $("shadeR").style.right = 0;
        $("length").textContent = time((b - a) / speed);
        let aspect =
          $("ratio").value === "original"
            ? aspectLabel(sourceArea().width, sourceArea().height)
            : $("ratio").selectedOptions[0].textContent;
        $("resultInfo").textContent =
          (aspect
            ? "Формат " +
              (["circle", "sticker"].includes(mode) ? "1:1" : aspect) +
              " · "
            : "") +
          time((b - a) / speed) +
          " · " +
          speed +
          "×";
        if ($("ruler").dataset.duration != d) {
          $("ruler").dataset.duration = d;
          $("ruler").replaceChildren(...Array.from({length:6},(_,i)=>{
            const label=document.createElement("span");
            label.textContent=time((d*i)/5).split(".")[0];
            return label;
          }));
        }
      }
      function limitSeconds() {
        return isSticker()
          ? 3
          : mode === "gif"
            ? 10
            : mode === "circle"
              ? 59.8
              : Infinity;
      }
      const clampTime = (n, low, high) => Math.min(high, Math.max(low, n));
      function setRange(a, b) {
        const d = v.duration, gap = Math.min(d, .01), limit = limitSeconds() * speed;
        $("start").value = a;
        $("end").value = b;
        $("start").min = Math.max(0, b - limit);
        $("start").max = b - gap;
        $("end").min = a + gap;
        $("end").max = Math.min(d, a + limit);
        const move = $("rangeMove");
        move.max = Math.max(0, d - (b - a));
        move.value = a;
        move.disabled = busy || Number(move.max) < .001;
        move.setAttribute("aria-valuetext", time(a));
        sync();
      }
      function constrain() {
        const d = v.duration;
        if (!Number.isFinite(d) || d <= 0) return;
        const gap = Math.min(d, .01), a = clampTime(Number($("start").value), 0, d-gap);
        setRange(a, clampTime(Number($("end").value), a+gap, Math.min(d, a+limitSeconds()*speed)));
      }
      function previewRange(a,b,position) {
        v.pause();
        setRange(a,b);
        v.currentTime = clampTime(position,0,v.duration);
        show("download",false);
      }
      function edit(which) {
        if(busy || !source || !Number.isFinite(v.duration))return;
        const field=$(which);
        const value=clampTime(Number(field.value),Number(field.min),Number(field.max));
        const a=which==="start"?value:Number($("start").value);
        const b=which==="end"?value:Number($("end").value);
        previewRange(a,b,value);
      }
      function slideRange(start,length){
        const a=clampTime(start,0,Math.max(0,v.duration-length));
        previewRange(a,Math.min(v.duration,a+length),a);
      }
      $("rangeMove").oninput=()=>{
        if(!busy && source)slideRange(Number($("rangeMove").value),Number($("end").value)-Number($("start").value));
      };
      const strip=$("strip");
      let gesture=null;
      strip.onpointerdown=e=>{
        if(gesture || busy || !source || !Number.isFinite(v.duration) || !e.isPrimary || e.button!==0)return;
        const a=Number($("start").value), b=Number($("end").value);
        const handle=e.target.closest(".handle");
        const action=handle ? (handle.id==="left"?"start":"end") : e.target===$("selection")?"move":"seek";
        gesture={id:e.pointerId,x:e.clientX,rect:strip.getBoundingClientRect(),a,b,action,moved:false};
        strip.setPointerCapture(e.pointerId);
      };
      function applyGesture(e, g) {
        const delta=(e.clientX-g.x)*v.duration/g.rect.width;
        if(g.action==="move")slideRange(g.a+delta,g.b-g.a);
        else if(g.action==="seek")v.currentTime=clampTime((e.clientX-g.rect.left)*v.duration/g.rect.width,0,v.duration);
        else {
          $(g.action).value=(g.action==="start"?g.a:g.b)+delta;
          edit(g.action);
        }
      }
      strip.onpointermove=e=>{
        if(!gesture || gesture.id!==e.pointerId)return;
        if(!gesture.moved && Math.abs(e.clientX-gesture.x)<3)return;
        gesture.moved=true;
        applyGesture(e,gesture);
      };
      strip.onpointerup=e=>{
        if(!gesture || gesture.id!==e.pointerId)return;
        const g=gesture;gesture=null;
        if(g.moved)applyGesture(e,g);
        else if(g.action==="seek" || g.action==="move")
          v.currentTime=clampTime((e.clientX-g.rect.left)*v.duration/g.rect.width,0,v.duration);
      };
      strip.onpointercancel=strip.onlostpointercapture=e=>{
        if(gesture?.id===e.pointerId)gesture=null;
      };
      for(const [id,field] of [["left","start"],["right","end"]]){
        $(id).onkeydown=e=>{
          if(busy || !source || !["ArrowLeft","ArrowRight"].includes(e.key))return;
          e.preventDefault();
          $(field).value=Number($(field).value)+(e.key==="ArrowLeft"?-1:1)*(e.shiftKey?1:.1);
          edit(field);
        };
      }
      function setSpeed(n) {
        speed = n;
        v.playbackRate = n;
        if (source && Number.isFinite(v.duration)) constrain();
        document
          .querySelectorAll("[data-speed]")
          .forEach((b) => b.classList.toggle("active", +b.dataset.speed === n));
        sync();
        show("download", false);
      }
      document.querySelectorAll("[data-speed]").forEach(
        (b) =>
          (b.onclick = () => {
            if (!busy) setSpeed(+b.dataset.speed);
          }),
      );
      $("reset").onclick = () => {
        if (busy || !source) return;
        v.pause();
        $("start").value = 0;
        $("end").value = v.duration;
        setSpeed(1);
        $("frameReset").click();
        $("quality").value = "720";
        $("sound").checked = true;
        $("format").value = "auto";
        v.currentTime = 0;
        update();
      };
      function formatMode() {
        
        $("export").textContent =
          mode === "circle"
            ? "Скачать MP4 для кружочка"
            : isSticker()
              ? "Скачать стикер"
              : mode === "gif"
                ? "Скачать GIF"
                : "Скачать видео";
        $("ratio").disabled = ["circle", "sticker"].includes(mode);
        show("stickerTarget", isSticker());
        let f = $("format");
        f.disabled = ["gif", "sticker", "circle"].includes(mode);
        if (f.disabled)
          f.value = mode === "circle" ? "mp4" : isSticker() ? "webm" : "gif";
        else if (f.dataset.locked === "yes") f.value = "auto";
        f.dataset.locked = f.disabled ? "yes" : "no";
      }
      let thumbGeneration=0,thumbController=null;
      async function thumbnails(f){
        thumbController?.abort();
        const controller=new AbortController(),signal=controller.signal;
        thumbController=controller;
        const token=++thumbGeneration,url=URL.createObjectURL(f),t=document.createElement("video");
        t.muted=true;t.playsInline=true;t.preload="auto";
        $("frames").replaceChildren();
        const wait=(event,action,ms)=>{
          return new Promise((resolve,reject)=>{
            if(signal.aborted){reject(signal.reason);return;}
            let done=false;
            const finish=error=>{
              if(done)return;done=true;clearTimeout(timer);
              t.removeEventListener(event,ready);t.removeEventListener("error",fail);
              signal.removeEventListener("abort",cancel);
              error?reject(error):resolve();
            };
            const ready=()=>finish(),fail=()=>finish(Error("Кадр недоступен")),cancel=()=>finish(signal.reason||Error("Отмена"));
            const timer=setTimeout(fail,ms);
            t.addEventListener(event,ready);t.addEventListener("error",fail);
            signal.addEventListener("abort",cancel,{once:true});
            try{action();}catch(error){finish(error);}
          });
        };
        try{
          await wait("loadeddata",()=>{t.src=url;t.load();},8000);
          const c=document.createElement("canvas");c.width=140;c.height=84;
          const x=c.getContext("2d");
          const count=matchMedia("(max-width:700px)").matches?4:8;
          for(let i=0;i<count;i++){
            if(signal.aborted||token!==thumbGeneration)break;
            const target=t.duration*(i+.1)/count;
            if(Math.abs(t.currentTime-target)>.01)await wait("seeked",()=>{t.currentTime=target;},3000);
            if(signal.aborted||token!==thumbGeneration)break;
            x.drawImage(t,0,0,140,84);
            const img=new Image();img.style.width=(100/count)+"%";img.src=c.toDataURL("image/jpeg",.65);
            $("frames").append(img);
          }
        }catch{}finally{
          t.pause();t.removeAttribute("src");t.load();URL.revokeObjectURL(url);
          if(thumbController===controller)thumbController=null;
        }
      }
      window.addEventListener("resize", () => {
        if (source) applyLayout();
      });
      $("targetKB").onchange = () => {
        show("download", false);
        $("sizeMeter").value = 0;
        $("sizeMeter").max = Number($("targetKB").value) * 1000;
        $("sizeInfo").textContent = "Размер проверяется после кодирования.";
      };
      $("quality").onchange =
        $("sound").onchange =
        $("format").onchange =
          () => show("download", false);
      sync();
      formatMode();
      function effectFilter() {
        return `brightness(${$("bright").value}) contrast(${$("contrast").value}) saturate(${$("sat").value})`;
      }
      $("wmEnabled").oninput=()=>{refreshEffects();sync();};
      function probeOutro(){
        if(!source)return Promise.resolve(null);
        if(outroProbe?.source===source)return outroProbe.promise;
        const initial=source, button=$("wmOutro");
        button.disabled=true;$("wmStatus").textContent="Проверяем последние секунды…";
        const promise=Promise.resolve().then(()=>findTikTokOutro(initial,v.duration))
          .then(cut=>{
            if(source===initial){
              $("wmStatus").textContent=cut===null?"Знакомая заставка не найдена.":("Найдена заставка с "+cut.toFixed(2)+" с. Нажмите кнопку для обрезки.");
            }
            return cut;
          }).catch(()=>{
            if(source===initial)$("wmStatus").textContent="Не удалось проверить заставку. Отметьте конец на шкале.";
            return null;
          }).finally(()=>{if(source===initial)button.disabled=false;});
        outroProbe={source:initial,promise};return promise;
      }
      $("wmOutro").onclick=async()=>{
        if(!source || busy)return;
        const initial=source, button=$("wmOutro"), oldEnd=$("end").value;
        button.disabled=true;$("wmStatus").textContent="Проверяем последние секунды…";
        try{
          const cut=await probeOutro();
          if(source!==initial || busy || oldEnd!==$("end").value)return;
          if(cut===null){$("wmStatus").textContent="Знакомая заставка не найдена. Конец можно выставить вручную.";return;}
          if(cut<=Number($("start").value)||cut>=Number(oldEnd)){$("wmStatus").textContent="Заставка вне выбранного фрагмента.";return;}
          $("end").value=cut.toFixed(3);edit("end");
          $("wmStatus").textContent="Конец фрагмента: "+cut.toFixed(2)+" с. Его можно изменить на шкале.";
        } catch {if(source===initial)$("wmStatus").textContent="Не удалось проверить заставку. Отметьте конец на шкале.";}
        finally{if(source===initial)button.disabled=false;}
      };
      function refreshEffects() {
        applyLayout();
        v.style.filter = effectFilter();
        $("overlay").textContent = $("captionText").value;
        show("download", false);
        show("resultPreview", false);
        $("checks").textContent = "";
      }
      function updateControlReadouts() {
        $("zoomVal").textContent =
          (+$("zoom").value).toFixed(2).replace(/\.00$/, "") + "×";
        $("panXVal").textContent = (+$("panX").value)
          .toFixed(2)
          .replace(/\.00$/, "");
        $("panYVal").textContent = (+$("panY").value)
          .toFixed(2)
          .replace(/\.00$/, "");
        $("brightVal").textContent = Math.round(+$("bright").value * 100) + "%";
        $("contrastVal").textContent =
          Math.round(+$("contrast").value * 100) + "%";
        $("satVal").textContent = Math.round(+$("sat").value * 100) + "%";
      }
      for (const id of [
        "ratio",
        "zoom",
        "panX",
        "panY",
        "bright",
        "contrast",
        "sat",
        "captionText",
      ])
        $(id).addEventListener("input", () => {
          refreshEffects();
          updateControlReadouts();
        });
      $("loopPreview").addEventListener("change", () => {
        v.loop = false;
      });
      $("frameReset").onclick = () => {
        resetWatermark();
        for (const id of ["zoom", "bright", "contrast", "sat"]) $(id).value = 1;
        for (const id of ["panX", "panY"]) $(id).value = 0;
        $("ratio").value = "original";
        $("captionText").value = "";
        updateControlReadouts();
        refreshEffects();
      };
      $("prevFrame").onclick = () => {
        if (source && !busy) {
          v.pause();
          v.currentTime = Math.max(0, v.currentTime - 1 / 30);
        }
      };
      $("nextFrame").onclick = () => {
        if (source && !busy) {
          v.pause();
          v.currentTime = Math.min(v.duration, v.currentTime + 1 / 30);
        }
      };
      $("theme").onclick = () => {
        document.body.classList.toggle("dark");
        try {
          localStorage.setItem(
            "kadr-theme",
            document.body.classList.contains("dark") ? "dark" : "light",
          );
        } catch (e) {}
      };
      try {
        if (localStorage.getItem("kadr-theme") === "dark")
          document.body.classList.add("dark");
      } catch (e) {}
      updateControlReadouts();

      let exportStarted = 0;
      function openExport() {
        exportStarted = performance.now();
        $("exportTitle").textContent = "Обработка видео";
        $("exportSteps").textContent = "Кодирование и проверка размера";
        $("percent").textContent = "0%";
        $("elapsed").textContent = "0 сек.";
        show("resultPreview", false);
        $("checks").textContent = "";
        $("exportDialog").showModal();
      }
      function updateExportUI() {
        if (!$("exportDialog").open || !busy) return;
        $("percent").textContent = Math.round($("progress").value) + "%";
        $("elapsed").textContent =
          Math.floor((performance.now() - exportStarted) / 1000) + " сек.";
        $("closeExport").disabled = busy;
      }
      setInterval(updateExportUI, 150);
      $("closeExport").onclick = () => {
        if (!busy) $("exportDialog").close();
      };
      $("exportDialog").addEventListener("cancel", (e) => {
        if (busy) e.preventDefault();
      });
      $("retryButton").onclick = () => {
        if(!busy && out && isAppleMobile() && isSticker()){$("exportDialog").showModal();return;}
        if (!busy && out && !$("download").classList.contains("hidden"))
          $("download").click();
      };
      $("playToggle").onclick = () => {
        if (!source || busy) return;
        if (v.paused) v.play().catch(() => {});
        else v.pause();
      };
      $("muteToggle").onclick = () => {
        v.muted = !v.muted;
        $("muteToggle").textContent = v.muted ? "Без звука" : "Звук";
      };
      function transportSync() {
        $("playToggle").setAttribute(
          "aria-label",
          v.paused ? "Воспроизвести" : "Пауза",
        );
        $("playToggle").textContent = v.paused ? "▶" : "Ⅱ";
        $("playTime").textContent =
          time(v.currentTime).split(".")[0] +
          " / " +
          time(v.duration || 0).split(".")[0];
      }
      for (const e of ["play", "pause", "timeupdate", "loadedmetadata"])
        v.addEventListener(e, transportSync);
      v.controls = false;
      let drag = null;
      const cropBox = $("viewbox");
      cropBox.addEventListener("pointerdown", (e) => {
        if (!source || busy) return;
        const g = cropGeometry(outputRatio());
        if (sourceArea().width - g.sw < 0.01 && sourceArea().height - g.sh < 0.01) return;
        drag = {
          x: e.clientX,
          y: e.clientY,
          px: +$("panX").value,
          py: +$("panY").value,
          g,
          scale: cropBox.clientWidth / g.sw,
        };
        cropBox.setPointerCapture(e.pointerId);
        cropBox.classList.add("dragging");
      });
      cropBox.addEventListener("pointermove", (e) => {
        if (!drag || busy) return;
        const clamp = (n) => Math.max(-1, Math.min(1, n));
        let dx = sourceArea().width - drag.g.sw,
          dy = sourceArea().height - drag.g.sh;
        if (dx > 0.01)
          $("panX").value = clamp(
            drag.px - (2 * (e.clientX - drag.x)) / drag.scale / dx,
          );
        if (dy > 0.01)
          $("panY").value = clamp(
            drag.py - (2 * (e.clientY - drag.y)) / drag.scale / dy,
          );
        refreshEffects();
        updateControlReadouts();
      });
      for (const ev of ["pointerup", "pointercancel", "lostpointercapture"])
        cropBox.addEventListener(ev, () => {
          drag = null;
          cropBox.classList.remove("dragging");
        });

      $("shareResult").onclick = async () => {
        if (!shareFile) return;
        try {
          await navigator.share({ files: [shareFile] });
        } catch (error) {
          if (error.name !== "AbortError") {show("download");$("status").textContent="Меню недоступно. Нажмите кнопку скачивания."; }
        }
      };

    