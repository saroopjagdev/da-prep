/**
 * Live hints for the sign-up and sign-in form. The browser's own "Please include an @" bubble only appears after the
 * submit press and vanishes, so a typo costs a failed attempt. These say what is wrong, in plain words, as soon as the
 * person leaves the field. Each returns an empty string when there is nothing to say.
 */

/** Common misspellings of big mail providers, mapped to the right domain. */
const DOMAIN_FIXES: Record<string, string> = {
  "gmial.com": "gmail.com",
  "gmai.com": "gmail.com",
  "gmail.co": "gmail.com",
  "gmail.con": "gmail.com",
  "gamil.com": "gmail.com",
  "hotmial.com": "hotmail.com",
  "hotmail.con": "hotmail.com",
  "hotmail.co": "hotmail.com",
  "outlook.con": "outlook.com",
  "yahooo.com": "yahoo.com",
  "yaho.com": "yahoo.com",
  "icloud.con": "icloud.com",
  "iclod.com": "icloud.com",
};

export function emailHint(raw: string): string {
  const email = raw.trim();
  if (!email) return "";
  if (/\s/.test(email)) return "Email addresses cannot contain spaces.";
  const at = email.indexOf("@");
  if (at === -1) return "Add an @, like you@example.com.";
  if (at === 0) return "Add the part before the @, like you@example.com.";
  if (email.indexOf("@", at + 1) !== -1) return "There is more than one @ in this address.";
  const domain = email.slice(at + 1).toLowerCase();
  if (!domain) return "Add the part after the @, like example.com.";
  if (!domain.includes(".")) return "Missing a dot after the @, like .com or .co.uk.";
  if (domain.startsWith(".") || domain.endsWith(".") || domain.includes("..")) return "Check the dots after the @.";
  const fix = DOMAIN_FIXES[domain];
  if (fix) return `Did you mean ${email.slice(0, at)}@${fix}?`;
  return "";
}

/** How far a password is from the minimum, shown while typing. Empty once it is long enough or untouched. */
export function passwordHint(password: string, min: number): string {
  if (!password || password.length >= min) return "";
  const left = min - password.length;
  return `${left} more character${left === 1 ? "" : "s"} to go.`;
}
