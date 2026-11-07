/** Provisional client-side limit; the backend limit remains authoritative. */
export const MAX_XML_IMPORT_BYTES = 10 * 1024 * 1024;

export type XmlValidationError =
  | "invalidType"
  | "empty"
  | "tooLarge"
  | "invalidXml"
  | "readError";

/** Parses XML only to verify well-formedness; it is never executed or rendered. */
export async function validateXmlFile(
  file: File,
): Promise<XmlValidationError | null> {
  if (!file.name.trim().toLowerCase().endsWith(".xml")) {
    return "invalidType";
  }
  if (file.size === 0) {
    return "empty";
  }
  if (file.size > MAX_XML_IMPORT_BYTES) {
    return "tooLarge";
  }

  let text: string;
  try {
    text = await file.text();
  } catch {
    return "readError";
  }

  if (!text.trim()) {
    return "empty";
  }

  try {
    const document = new DOMParser().parseFromString(text, "application/xml");
    if (
      document.getElementsByTagName("parsererror").length > 0 ||
      !document.documentElement
    ) {
      return "invalidXml";
    }
  } catch {
    return "invalidXml";
  }

  return null;
}
