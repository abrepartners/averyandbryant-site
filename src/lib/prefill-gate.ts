type Decision = {
  allow: boolean;
  reason:
    | "lookup-failed"
    | "new-email"
    | "phone-match"
    | "phone-mismatch"
    | "short-phone"
    | "page-full";
};

function record(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

export function normalizeEmail(value: unknown): string {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

export function last10(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const digits = value.replace(/\D/g, "");
  return digits.length >= 10 ? digits.slice(-10) : null;
}

export function decide(
  customer: { email: string; phone?: string },
  customers: unknown,
  members: unknown,
): Decision {
  const phone = last10(customer.phone);
  if (!phone) return { allow: false, reason: "short-phone" };

  const customerData = record(customers)?.data;
  const memberData = record(members)?.data;
  if (!Array.isArray(customerData) || !Array.isArray(memberData)) {
    return { allow: false, reason: "lookup-failed" };
  }
  if (customerData.length >= 100 || memberData.length >= 100) {
    return { allow: false, reason: "page-full" };
  }

  const email = normalizeEmail(customer.email);
  const phones: unknown[] = [];
  let matched = false;
  for (const value of customerData) {
    const entry = record(value);
    if (!entry) continue;
    const owner = record(entry.owner);
    if (
      normalizeEmail(entry.email) === email ||
      normalizeEmail(owner?.email) === email
    ) {
      matched = true;
      phones.push(entry.phone, owner?.phone);
    }
    if (Array.isArray(entry.users)) {
      for (const value of entry.users) {
        const user = record(value);
        if (user && normalizeEmail(user.email) === email) {
          matched = true;
          phones.push(user.phone);
        }
      }
    }
  }
  for (const value of memberData) {
    const member = record(value);
    if (member && normalizeEmail(member.email) === email) {
      matched = true;
      phones.push(member.phone);
    }
  }

  if (!matched) return { allow: true, reason: "new-email" };
  const allow = phones.some((stored) => last10(stored) === phone);
  return { allow, reason: allow ? "phone-match" : "phone-mismatch" };
}
