function runMediaCodec(job, signal) {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(signal.reason);
      return;
    }
    const worker = new Worker("./codecs/worker.js");
    let finished=false;
    const abort = () => finish(signal.reason || Error("Обработка отменена"));
    const timer=setTimeout(()=>finish(Error("Превышено время обработки видео.")),180000);
    function finish(error, bytes) {
      if(finished)return;finished=true;
      clearTimeout(timer);
      signal.removeEventListener("abort", abort);
      worker.terminate();
      if (error) reject(error);
      else resolve(bytes);
    }
    signal.addEventListener("abort", abort, { once: true });
    worker.onmessage = ({ data }) =>
      finish(data.error ? Error(data.error) : null, data.bytes);
    worker.onerror = () =>
      finish(
        Error(
          "Не удалось запустить модуль WebM. Проверьте подключение и свободную память телефона.",
        ),
      );
    worker.onmessageerror=()=>finish(Error("Некорректный ответ модуля обработки."));
    try{worker.postMessage(job);}catch(error){finish(error);}
  });
}

async function encodeStickerLocally(a, b, canvas, draw, signal) {
  const duration = (b - a) / speed,
    limit = Number($("targetKB").value) * 1000;
  const count = Math.max(1, Math.floor(duration * 24));
  const frames = [];
  v.pause();
  for (let i = 0; i < count; i++) {
    signal.throwIfAborted();
    await seekTo(a + ((b - a) * i) / count);
    draw();
    const frame = await new Promise((resolve) =>
      canvas.toBlob(resolve, "image/png"),
    );
    if (!frame) throw Error("Не удалось прочитать кадр видео.");
    frames.push(frame);
    $("progress").value = (60 * (i + 1)) / count;
    $("status").textContent = "Готовим кадры стикера…";
  }
  $("status").textContent =
    "Запись VP9 на устройстве. При первом запуске загружается модуль WebM…";
  const bytes = await runMediaCodec(
    { kind: "sticker", frames, duration, limit },
    signal,
  );
  $("sizeMeter").max = limit;
  $("sizeMeter").value = bytes.byteLength;
  $("sizeInfo").textContent =
    "Готово: " + (bytes.byteLength / 1000).toFixed(1) + " КБ";
  return new Blob([bytes], { type: "video/webm" });
}
