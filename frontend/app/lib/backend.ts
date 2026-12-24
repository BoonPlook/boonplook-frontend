export type UserProfile = {
  user_id?: number;
  name: string;
  email: string;
  phone_number: string;
  line_user_id: string;
};

type LoginResult = {
  registered?: boolean;
  token: string;
};

const authTokenKey = "boonplook_auth_token";

async function requestJson(
  path: string,
  init: RequestInit = {},
  options: { allowNonJsonSuccess?: boolean } = {},
): Promise<unknown> {
  const response = await fetch(path, {
    ...init,
    headers: {
      Accept: "application/json",
      ...init.headers,
    },
    cache: "no-store",
  });

  const responseText = await response.text();
  let payload: unknown;
  try {
    payload = responseText ? JSON.parse(responseText) : {};
  } catch {
    if (response.ok && options.allowNonJsonSuccess) {
      payload = responseText;
    } else if (!response.ok) {
      throw new ApiError(`เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ (${response.status})`, response.status);
    } else {
      throw new ApiError("เซิร์ฟเวอร์ส่งข้อมูลที่ไม่ถูกต้อง", response.status);
    }
  }

  if (!response.ok) {
    throw new ApiError(readMessage(payload) || `เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ (${response.status})`, response.status);
  }
  return payload;
}

export class ApiError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
    this.name = "ApiError";
  }
}

function readMessage(value: unknown): string | null {
  if (typeof value !== "object" || value === null) return null;
  const record = value as Record<string, unknown>;
  for (const key of ["message", "error", "detail"]) {
    if (typeof record[key] === "string") return record[key];
  }
  return null;
}

function readToken(value: unknown): string | null {
  if (typeof value !== "object" || value === null) return null;
  const record = value as Record<string, unknown>;
  for (const key of ["token", "access_token", "accessToken", "jwt", "JWT"]) {
    if (typeof record[key] === "string" && record[key]) return record[key];
  }
  if (typeof record.data === "object" && record.data !== null) return readToken(record.data);
  return null;
}

function readString(record: Record<string, unknown>, ...keys: string[]) {
  for (const key of keys) {
    if (typeof record[key] === "string") return record[key];
  }
  return null;
}

export async function loginWithLine(lineUserId: string, idToken: string): Promise<LoginResult> {
  const payload = await requestJson("/api/auth/login", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${idToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ line_user_id: lineUserId }),
  });

  if (typeof payload === "object" && payload !== null) {
    const record = payload as Record<string, unknown>;
    if (record.registered === false) return { registered: false, token: "" };
    const token = readToken(record);
    if (token) return { registered: true, token };
  }
  throw new Error("เข้าสู่ระบบไม่สำเร็จ: ไม่พบ JWT ในข้อมูลตอบกลับจากเซิร์ฟเวอร์");
}

export async function registerWithLine(
  details: Pick<UserProfile, "name" | "email" | "phone_number"> & { line_user_id: string },
  idToken: string,
) {
  const payload = await requestJson("/api/auth/register", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${idToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(details),
  });
  const token = readToken(payload);
  if (!token) throw new Error("สมัครสมาชิกไม่สำเร็จ: ไม่พบ JWT ในข้อมูลตอบกลับจากเซิร์ฟเวอร์");
  return token;
}

export async function getUserProfile(token: string): Promise<UserProfile> {
  const payload = await requestJson("/api/users/profile", {
    headers: { Authorization: `Bearer ${token}` },
  });
  const record = payload as Record<string, unknown>;
  const candidate =
    typeof record?.user === "object" && record.user !== null
      ? record.user
      : typeof record?.data === "object" && record.data !== null
        ? record.data
        : payload;
  if (typeof candidate !== "object" || candidate === null) {
    throw new Error("เซิร์ฟเวอร์ส่งข้อมูลโปรไฟล์ไม่ถูกต้อง");
  }

  const user = candidate as Record<string, unknown>;
  const name = readString(user, "name", "Name");
  const email = readString(user, "email", "Email");
  const phoneNumber = readString(user, "phone_number", "PhoneNumber");
  const lineUserId = readString(user, "line_user_id", "LineUserID");
  if (!name || !email || !phoneNumber || !lineUserId) {
    throw new Error("ข้อมูลโปรไฟล์จากเซิร์ฟเวอร์ไม่ครบถ้วน");
  }

  return {
    user_id: typeof user.user_id === "number" ? user.user_id : typeof user.UserID === "number" ? user.UserID : undefined,
    name,
    email,
    phone_number: phoneNumber,
    line_user_id: lineUserId,
  };
}

export async function updateUserProfile(
  token: string,
  details: Pick<UserProfile, "name" | "email" | "phone_number">,
) {
  await requestJson("/api/users/profile", {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(details),
  }, { allowNonJsonSuccess: true });
}

export function saveAuthToken(token: string) {
  window.sessionStorage.setItem(authTokenKey, token);
}

export function getAuthToken() {
  return window.sessionStorage.getItem(authTokenKey);
}

export function clearAuthToken() {
  window.sessionStorage.removeItem(authTokenKey);
}
