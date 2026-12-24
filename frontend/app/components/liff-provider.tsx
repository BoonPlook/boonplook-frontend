"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";

type LiffClient = (typeof import("@line/liff"))["default"];

export type LineProfile = {
  userId: string;
  displayName: string;
  pictureUrl: string | null;
};

type LiffContextValue = {
  isReady: boolean;
  lineUserId: string | null;
  lineIdToken: string | null;
  lineProfile: LineProfile | null;
  error: string | null;
  login: () => Promise<void>;
  reconnect: () => Promise<void>;
};

let liffInitialization: Promise<LiffClient> | null = null;

function initializeLiff(liffId: string) {
  if (!liffInitialization) {
    liffInitialization = import("@line/liff")
      .then(async ({ default: liff }) => {
        await liff.init({ liffId });
        return liff;
      })
      .catch((cause: unknown) => {
        liffInitialization = null;
        throw cause;
      });
  }
  return liffInitialization;
}

const LiffContext = createContext<LiffContextValue | null>(null);

export function LiffProvider({ children }: Readonly<{ children: React.ReactNode }>) {
  const liffId = process.env.NEXT_PUBLIC_LIFF_ID;
  const [liffClient, setLiffClient] = useState<LiffClient | null>(null);
  const [isReady, setIsReady] = useState(!liffId);
  const [lineUserId, setLineUserId] = useState<string | null>(null);
  const [lineIdToken, setLineIdToken] = useState<string | null>(null);
  const [lineProfile, setLineProfile] = useState<LineProfile | null>(null);
  const [error, setError] = useState<string | null>(
    liffId ? null : "ยังไม่ได้ตั้งค่า NEXT_PUBLIC_LIFF_ID ในไฟล์ environment",
  );

  useEffect(() => {
    let active = true;
    if (!liffId) return;

    void initializeLiff(liffId)
      .then(async (liff) => {
        if (!active) return;
        setLiffClient(liff);

        if (liff.isLoggedIn()) {
          const idToken = liff.getIDToken();
          const tokenUserId = liff.getDecodedIDToken()?.sub;
          if (!idToken || !tokenUserId) {
            throw new Error("LINE ไม่ได้ส่ง ID token กรุณาตรวจสอบ LIFF scope: openid");
          }

          let profile: Awaited<ReturnType<typeof liff.getProfile>>;
          try {
            profile = await liff.getProfile();
          } catch (cause) {
            const detail = cause instanceof Error ? ` (${cause.message})` : "";
            throw new Error(`ดึงโปรไฟล์ LINE ไม่สำเร็จ กรุณาเปิด LIFF scope: profile${detail}`);
          }
          if (!active) return;
          if (profile.userId !== tokenUserId) {
            throw new Error("LINE user ID ไม่ตรงกับ ID token");
          }

          setLineIdToken(idToken);
          setLineUserId(profile.userId);
          setLineProfile({
            userId: profile.userId,
            displayName: profile.displayName,
            pictureUrl: profile.pictureUrl || null,
          });
        }
        if (active) setIsReady(true);
      })
      .catch((cause: unknown) => {
        if (!active) return;
        setError(cause instanceof Error ? cause.message : "ไม่สามารถเริ่มต้น LINE LIFF ได้");
        setIsReady(true);
      });

    return () => {
      active = false;
    };
  }, [liffId]);

  const value = useMemo<LiffContextValue>(
    () => ({
      isReady,
      lineUserId,
      lineIdToken,
      lineProfile,
      error,
      login: async () => {
        if (!liffClient) {
          throw new Error(error || "ยังเชื่อมต่อ LINE ไม่สำเร็จ กรุณาตรวจสอบการตั้งค่า LIFF");
        }
        if (!liffClient.isLoggedIn()) {
          liffClient.login({ redirectUri: window.location.href });
        }
      },
      reconnect: async () => {
        if (!liffClient) {
          throw new Error(error || "ยังเชื่อมต่อ LINE ไม่สำเร็จ กรุณาตรวจสอบการตั้งค่า LIFF");
        }
        liffClient.logout();
        setLineIdToken(null);
        setLineUserId(null);
        setLineProfile(null);
        if (liffClient.isInClient()) {
          window.location.reload();
          return;
        }
        liffClient.login({ redirectUri: window.location.href });
      },
    }),
    [error, isReady, liffClient, lineIdToken, lineProfile, lineUserId],
  );

  return <LiffContext.Provider value={value}>{children}</LiffContext.Provider>;
}

export function useLiff() {
  const context = useContext(LiffContext);
  if (!context) throw new Error("useLiff must be used within LiffProvider");
  return context;
}
