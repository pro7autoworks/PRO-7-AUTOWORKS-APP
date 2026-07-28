/**
 * Utility formater for formatting vehicle plate numbers.
 * Inserts spaces between contiguous blocks of alphabetical letters and digits.
 * E.g. "JKD8863" -> "JKD 8863"
 * E.g. "WA9918V" -> "WA 9918 V"
 */
export const formatPlateNumber = (val: string): string => {
  // Convert to uppercase and strip all characters except letters and numbers
  const clean = val.toUpperCase().replace(/[^A-Z0-9]/g, "");
  
  // Find all contiguous segments of either alphabets or digits
  const segments = clean.match(/[A-Z]+|\d+/g);
  
  if (!segments) return clean;
  
  return segments.join(" ");
};

/**
 * Utility formatter for formatting vehicle mileage.
 * Force formats numeric formats like 102986 and 90877 to "102, 986 KM" and "90, 877 KM" respectively.
 */
export const formatMileageToDisplay = (val: string | number | null | undefined): string => {
  if (val === null || val === undefined) return "";
  const clean = String(val).trim();
  if (!clean) return "";

  // Extract all digits
  const digits = clean.replace(/\D/g, "");
  if (!digits) return clean;

  const num = parseInt(digits, 10);
  const formattedNum = num.toLocaleString("en-US").replace(/,/g, ", ");
  return `${formattedNum} KM`;
};

/**
 * Utility formatter for formatting phone numbers to Malaysian mobile standard.
 * - 10 digits total: formatted as "XXX XXX XXXX" (e.g. "016 207 4700")
 * - 11 digits total: formatted as "XXX XXXX XXXX" (e.g. "011 2078 5859")
 */
export const formatPhoneNumber = (val: string | null | undefined): string => {
  if (!val) return "";
  let digits = val.replace(/\D/g, "");
  
  // Normalize Malaysian country code 60 to 0 if it starts with 601 and has a standard length
  if (digits.startsWith("601") && (digits.length === 11 || digits.length === 12)) {
    digits = "0" + digits.slice(2);
  } else if (digits.startsWith("1") && (digits.length === 9 || digits.length === 10)) {
    digits = "0" + digits;
  }

  if (!digits) return "";

  // If starts with "011", format as XXX XXXX XXXX (typical 11-digit Malaysia mobile format)
  if (digits.startsWith("011")) {
    if (digits.length <= 3) {
      return digits;
    } else if (digits.length <= 7) {
      return `${digits.slice(0, 3)} ${digits.slice(3)}`;
    } else {
      return `${digits.slice(0, 3)} ${digits.slice(3, 7)} ${digits.slice(7, 11)}${digits.length > 11 ? " " + digits.slice(11) : ""}`;
    }
  } else {
    // Standard 10-digit Malaysia mobile format: XXX XXX XXXX
    if (digits.length <= 3) {
      return digits;
    } else if (digits.length <= 6) {
      return `${digits.slice(0, 3)} ${digits.slice(3)}`;
    } else {
      return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6, 10)}${digits.length > 10 ? " " + digits.slice(10) : ""}`;
    }
  }
};

/**
 * Utility formatter for converting "YYYY-MM-DD" date strings to "DD-MM-YYYY" style.
 * E.g. "2026-07-17" -> "17-07-2026"
 */
export const formatDateToDisplay = (dateStr: string | null | undefined): string => {
  if (!dateStr) return "";
  const trimmed = dateStr.trim();
  // Match standard YYYY-MM-DD
  const match = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (match) {
    const [, year, month, day] = match;
    return `${day}-${month}-${year}`;
  }
  // Try to handle YYYY-MM-DD with hours/times if present
  const matchWithTime = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})[T ]/);
  if (matchWithTime) {
    const year = trimmed.slice(0, 4);
    const month = trimmed.slice(5, 7);
    const day = trimmed.slice(8, 10);
    return `${day}-${month}-${year}`;
  }
  return trimmed;
};


