import { parsePartyImagePath } from "../../../shared/party-images.js";
import { fetchPartyProgrammingImage } from "../../pages/party/partyApi.js";

async function readExternalImage(source) {
  const response = await fetch(source, {
    credentials: "omit",
    referrerPolicy: "no-referrer",
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(`图片请求失败（${response.status}）`);
  const blob = await response.blob();
  if (!blob.type.startsWith("image/")) throw new Error("链接未返回图片");
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve({ dataUrl: reader.result });
    reader.onerror = () => reject(new Error("读取图片失败"));
    reader.readAsDataURL(blob);
  });
}

export async function resolvePartyPreviewImages(html, roomId, token, { inlineExternalImages = false } = {}) {
  const document = new DOMParser().parseFromString(String(html || ""), "text/html");
  const images = [...document.querySelectorAll("img[src]")];
  const requests = new Map();
  for (const image of images) {
    const source = image.getAttribute("src");
    const asset = parsePartyImagePath(source);
    if (requests.has(source)) continue;
    if (asset) {
      requests.set(source, () => fetchPartyProgrammingImage(roomId, asset.id, token));
    } else if (inlineExternalImages && source && !/^data:image\//i.test(source)) {
      if (!/^(https?:)?\/\//i.test(source)) {
        throw new Error("图片路径无法导出，请使用“为 src 选择图片”上传素材后重试。");
      }
      requests.set(source, () => readExternalImage(source).catch(() => {
        throw new Error("外链图片无法读取或不允许跨域下载，请使用“为 src 选择图片”上传该图片后重试。");
      }));
    }
  }
  const resolved = new Map(await Promise.all([...requests].map(async ([source, request]) => {
    const result = await request();
    if (!/^data:image\//i.test(result?.dataUrl || "")) throw new Error("图片读取失败，请稍后重试。");
    return [source, result.dataUrl];
  })));
  for (const image of images) {
    const dataUrl = resolved.get(image.getAttribute("src"));
    if (dataUrl) image.setAttribute("src", dataUrl);
  }
  return `<!doctype html>\n${document.documentElement.outerHTML}`;
}
