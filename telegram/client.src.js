import { TelegramClient, MemoryStorage } from "@mtcute/web";
import QRCode from "qrcode";

export function createClient(id, hash) {
  return new TelegramClient({
    apiId: id, apiHash: hash, storage: new MemoryStorage(),
    initConnectionOptions: { deviceModel: "Кадр Web", appVersion: "0.17" }
  });
}
export function drawQR(canvas, url) {
  return QRCode.toCanvas(canvas, url, {width: 216, margin: 4});
}
export function sendCircle(client, file, duration) {
  return client.sendMedia("self", { type: "video", file, isRound: true, width: 640, height: 640,
    duration, fileName: "circle.mp4", fileMime: "video/mp4" });
}
export function createPack(client, title, shortName, items) {
  return client.createStickerSet({owner: "self", title, shortName, stickers: items.map(({file, emoji}) => ({
    file: { type: "document", file, fileName: "sticker.webm", fileMime: "video/webm" }, emojis: emoji
  }))});
}

