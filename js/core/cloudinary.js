/* Envio de imagens/vídeos para o Cloudinary (upload "unsigned" direto do navegador). */
import { config, isCloudinaryConfigured } from "../config.js";

/** Reduz fotos grandes de celular antes de enviar (mais rápido e economiza sua cota do Cloudinary). */
export async function downscale(file, max = 2200, quality = 0.88) {
  if (!file.type.startsWith("image/") || /svg|gif/.test(file.type)) return file;
  const bmp = await createImageBitmap(file);
  const r = Math.min(1, max / Math.max(bmp.width, bmp.height));
  if (r === 1 && file.size < 1.5e6) return file;
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * r); c.height = Math.round(bmp.height * r);
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((res) => c.toBlob(res, "image/jpeg", quality));
}

const readAsDataUrl = (blob) => new Promise((res, rej) => {
  const fr = new FileReader();
  fr.onload = () => res(fr.result);
  fr.onerror = () => rej(new Error("Não foi possível ler o arquivo."));
  fr.readAsDataURL(blob);
});

/** Retorna { type: 'image'|'video', url, publicId? } */
export async function uploadFile(file, { onProgress, folder } = {}) {
  const isVideo = file.type.startsWith("video/");

  if (!isCloudinaryConfigured()) {
    if (isVideo) throw new Error("Enviar vídeo exige o Cloudinary configurado. Por enquanto, cole o link de um vídeo.");
    const small = await downscale(file, 1100, 0.8);          // modo demonstração: guarda no navegador
    return { type: "image", url: await readAsDataUrl(small) };
  }

  const body = isVideo ? file : await downscale(file);
  const fd = new FormData();
  fd.append("file", body);
  fd.append("upload_preset", config.cloudinary.uploadPreset);
  fd.append("folder", folder || config.cloudinary.folder);

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `https://api.cloudinary.com/v1_1/${config.cloudinary.cloudName}/${isVideo ? "video" : "image"}/upload`);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(e.loaded / e.total);
    xhr.onload = () => {
      let j = {}; try { j = JSON.parse(xhr.responseText); } catch { /* ignora */ }
      if (xhr.status >= 200 && xhr.status < 300) resolve({ type: isVideo ? "video" : "image", url: j.secure_url, publicId: j.public_id });
      else reject(new Error(j.error?.message || `O Cloudinary recusou o envio (${xhr.status}). Confira o nome da conta e o upload preset.`));
    };
    xhr.onerror = () => reject(new Error("Sem conexão com o Cloudinary."));
    xhr.send(fd);
  });
}
