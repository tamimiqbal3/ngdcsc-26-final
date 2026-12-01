import { handlePdfProxy, type ProxyRequestLike, type ProxyResponseLike } from './_pdfProxy.ts';

export default async function handler(req: ProxyRequestLike, res: ProxyResponseLike) {
  return handlePdfProxy(req, res);
}
