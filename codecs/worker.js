/* Single job per worker. Termination also releases FFmpeg's WASM heap. */
importScripts("./ffmpeg-core.js");

self.onmessage = async ({ data: job }) => {
  try {
    if(!job || !["sticker","finish-sticker","remux","convert"].includes(job.kind))
      throw Error("Недопустимый тип обработки.");
    if(job.kind==="sticker"){
      if(!Array.isArray(job.frames)||job.frames.length<1||job.frames.length>72||
        !Number.isFinite(job.duration)||job.duration<=0||job.duration>3.01||
        !Number.isFinite(job.limit)||job.limit<1000||job.limit>1024*1024)
        throw Error("Некорректные параметры стикера.");
      let total=0;
      for(const frame of job.frames){
        if(!(frame instanceof Blob)||frame.size<8||frame.size>2*1024*1024||frame.type!=="image/png")
          throw Error("Некорректный кадр.");
        total+=frame.size;
      }
      if(total>96*1024*1024)throw Error("Слишком много данных для обработки.");
    }else{
      if(!(job.file instanceof Blob)||job.file.size<4||job.file.size>256*1024*1024)
        throw Error("Недопустимый размер видео.");
      const signature=new Uint8Array(await job.file.slice(0,4).arrayBuffer());
      if(signature[0]!==0x1a||signature[1]!==0x45||signature[2]!==0xdf||signature[3]!==0xa3)
        throw Error("Файл не является контейнером WebM/Matroska.");
    }
    const wasmURL = new URL("./ffmpeg-core.wasm", self.location.href).href;
    const core = await createFFmpegCore({
      mainScriptUrlOrBlob: "#" + btoa(JSON.stringify({ wasmURL })),
    });
    function convert(args) {
      core.reset();
      return (
        core.exec("-hide_banner", "-loglevel", "error", "-y", "-protocol_whitelist", "file", ...args) === 0
      );
    }
    let output;
    if (job.kind === "sticker") {
      const rate = Math.max(
        8000,
        Math.floor((job.limit * 8 * 0.82) / job.duration),
      );
      for (let i = 0; i < job.frames.length; i++) {
        core.FS.writeFile(
          "frame" + String(i).padStart(3, "0") + ".png",
          new Uint8Array(await job.frames[i].arrayBuffer()),
        );
      }
      // Independent VP9 frames avoid inter-frame encoder traps in single-threaded libvpx/WASM.
      for (const factor of [1, 0.6, 0.32, 0.16]) {
        const bitrate = String(Math.floor(rate * factor));
        if (
          !convert([
            "-framerate",
            "24",
            "-i",
            "frame%03d.png",
            "-an",
            "-c:v",
            "libvpx-vp9",
            "-pix_fmt",
            "yuv420p",
            "-threads",
            "1",
            "-deadline",
            "good",
            "-g",
            "1",
            "-lag-in-frames",
            "0",
            "-auto-alt-ref",
            "0",
            "-row-mt",
            "0",
            "-tile-columns",
            "0",
            "-cpu-used",
            "5",
            "-b:v",
            bitrate,
            "-t",
            String(job.duration),
            "out.webm",
          ])
        ) {
          throw Error("Не удалось записать стикер VP9.");
        }
        output = core.FS.readFile("out.webm");
        if (output.length <= job.limit) break;
      }
      if (output.length > job.limit)
        throw Error(
          "Стикер не помещается в выбранный размер. Сократите фрагмент.",
        );
    } else {
      core.FS.writeFile(
        "input.webm",
        new Uint8Array(await job.file.arrayBuffer()),
      );
      if(job.kind === "finish-sticker"){
        if(!convert(["-i","input.webm","-map","0:v:0","-an","-t","3","-c","copy","out.webm"]))
          throw Error("Не удалось записать длительность WebM.");
        output=core.FS.readFile("out.webm");
      } else if (job.kind === "remux") {
        if (
          !convert([
            "-i",
            "input.webm",
            "-map",
            "0:v:0",
            "-map",
            "0:a:0?",
            "-c",
            "copy",
            "out.webm",
          ])
        )
          throw Error("Не удалось восстановить индекс WebM.");
        output = core.FS.readFile("out.webm");
      } else {
        if (
          !convert([
            "-i",
            "input.webm",
            "-map",
            "0:v:0",
            "-map",
            "0:a:0?",
            "-vf",
            "scale=trunc(iw/2)*2:trunc(ih/2)*2",
            "-c:v",
            "libx264",
            "-preset",
            "ultrafast",
            "-crf",
            "18",
            "-threads",
            "1",
            "-pix_fmt",
            "yuv420p",
            "-c:a",
            "aac",
            "-movflags",
            "+faststart",
            "out.mp4",
          ])
        )
          throw Error(
            "Не удалось прочитать видеодорожку WebM. Проверьте, что файл скачан полностью и содержит видео.",
          );
        output = core.FS.readFile("out.mp4");
      }
    }
    self.postMessage({ bytes: output.buffer }, [output.buffer]);
  } catch (error) {
    self.postMessage({
      error:
        error instanceof WebAssembly.RuntimeError
          ? "Телефону не удалось обработать это видео. Попробуйте более короткий фрагмент."
          : error.message || "Не удалось обработать файл на устройстве.",
    });
  }
};
