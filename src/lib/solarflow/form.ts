export function formText(data: FormData, key: string) {
  const value = data.get(key);
  return typeof value === "string" ? value : "";
}
export function canReadInvoice(consent: boolean, fileName: string) {
  return consent && fileName.length > 0;
}
