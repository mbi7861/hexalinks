/**
 * Admin password policy — one definition shared by the live checklist in the
 * browser and the server-side check, so they can never disagree.
 *
 * Change the numbers here to change the rules everywhere.
 */
export const PASSWORD_POLICY = {
  minLength: 8,
  maxLength: 10,
  uppercase: 1,
  digits: 2,
  special: 1,
} as const;

export interface PasswordRule {
  id: "length" | "uppercase" | "digits" | "special" | "spaces";
  label: string;
  met: boolean;
}

const count = (value: string, pattern: RegExp) => (value.match(pattern) ?? []).length;

export function evaluatePassword(password: string): { valid: boolean; rules: PasswordRule[] } {
  const { minLength, maxLength, uppercase, digits, special } = PASSWORD_POLICY;
  const rules: PasswordRule[] = [
    {
      id: "length",
      label: `${minLength}–${maxLength} characters`,
      met: password.length >= minLength && password.length <= maxLength,
    },
    {
      id: "uppercase",
      label: `At least ${uppercase} capital letter`,
      met: count(password, /[A-Z]/g) >= uppercase,
    },
    {
      id: "digits",
      label: `At least ${digits} numbers`,
      met: count(password, /[0-9]/g) >= digits,
    },
    {
      id: "special",
      label: `At least ${special} special character (e.g. ! @ # $)`,
      met: count(password, /[^A-Za-z0-9\s]/g) >= special,
    },
    { id: "spaces", label: "No spaces", met: password.length > 0 && !/\s/.test(password) },
  ];
  return { valid: rules.every((rule) => rule.met), rules };
}

/** First unmet rule, phrased as an error message. */
export function passwordPolicyError(password: string): string | null {
  const failed = evaluatePassword(password).rules.find((rule) => !rule.met);
  return failed ? `Password needs: ${failed.label.toLowerCase()}.` : null;
}
