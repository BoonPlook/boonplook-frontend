"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Brand } from "@/app/components/brand";
import { RiceFieldIllustration } from "@/app/components/illustrations";
import { useLiff } from "@/app/components/liff-provider";
import { ApiError, clearAuthToken, loginWithLine, saveAuthToken } from "@/app/lib/backend";

const continueToRegisterKey = "boonplook_continue_to_register";

export default function LoginPage() {
  const router = useRouter();
  const { isReady, lineUserId, lineIdToken, lineProfile, error: liffError, login, reconnect } = useLiff();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tokenExpired, setTokenExpired] = useState(false);
  const attemptedToken = useRef<string | null>(null);

  const authenticate = useCallback(async () => {
    if (!lineUserId || !lineIdToken) return;
    setBusy(true);
    setError(null);
    try {
      const result = await loginWithLine(lineUserId, lineIdToken);
      if (result.registered === false) {
        clearAuthToken();
        router.replace("/register");
        return;
      }
      saveAuthToken(result.token);
      router.replace("/profile");
    } catch (cause) {
      if (cause instanceof ApiError && cause.message === "LINE ID token expired") {
        setError("เซสชัน LINE หมดอายุ กรุณาโหลดหน้าใหม่เพื่อเชื่อมต่ออีกครั้ง");
        setTokenExpired(true);
      } else {
        setError(cause instanceof Error ? cause.message : "เข้าสู่ระบบไม่สำเร็จ");
      }
    } finally {
      setBusy(false);
    }
  }, [lineIdToken, lineUserId, router]);

  useEffect(() => {
    if (
      !lineUserId ||
      !lineIdToken ||
      window.sessionStorage.getItem(continueToRegisterKey) !== "true" ||
      attemptedToken.current === lineIdToken
    ) {
      return;
    }
    window.sessionStorage.removeItem(continueToRegisterKey);
    attemptedToken.current = lineIdToken;
    void authenticate();
  }, [authenticate, lineIdToken, lineUserId]);

  async function handleLogin() {
    setError(null);
    setTokenExpired(false);
    setBusy(true);
    try {
      if (lineUserId && lineIdToken && lineProfile) {
        attemptedToken.current = lineIdToken;
        await authenticate();
        return;
      }
      window.sessionStorage.setItem(continueToRegisterKey, "true");
      await login();
    } catch (cause) {
      window.sessionStorage.removeItem(continueToRegisterKey);
      setError(cause instanceof Error ? cause.message : "ไม่สามารถเชื่อมต่อ LINE ได้");
    } finally {
      setBusy(false);
    }
  }

  async function handleReconnect() {
    setError(null);
    setBusy(true);
    try {
      window.sessionStorage.setItem(continueToRegisterKey, "true");
      await reconnect();
    } catch (cause) {
      window.sessionStorage.removeItem(continueToRegisterKey);
      setTokenExpired(false);
      setError(cause instanceof Error ? cause.message : "ไม่สามารถเชื่อมต่อ LINE ใหม่ได้");
    } finally {
      setBusy(false);
    }
  }

  const statusMessage = liffError
    ? null
    : !isReady
      ? "กำลังเชื่อมต่อ LINE..."
      : lineProfile
        ? `เชื่อมต่อ LINE แล้วในชื่อ ${lineProfile.displayName} กดปุ่มเพื่อตรวจสอบบัญชี`
        : "เชื่อมต่อบัญชี LINE เพื่อเข้าสู่ระบบ";

  return (
    <main className="app-frame login-page">
      <header className="login-header">
        <Brand />
        <h1>ยินดีต้อนรับสู่บุญปลูก</h1>
        <p>ผู้ช่วยเกษตรอัจฉริยะบน LINE</p>
      </header>

      <div className="illustration-wrap">
        <RiceFieldIllustration />
      </div>

      <footer className="login-footer">
        {(error || liffError) && (
          <p className="form-message error-message" role="alert">
            {error || liffError}
          </p>
        )}
        {tokenExpired && (
          <button className="button button-outline" type="button" onClick={handleReconnect} disabled={busy}>
            เชื่อมต่อ LINE ใหม่
          </button>
        )}
        {busy && <p className="status-message" role="status">กำลังตรวจสอบบัญชีกับระบบ...</p>}
        <button className="button button-primary line-login-button" type="button" onClick={handleLogin} disabled={!isReady || busy}>
          <span className="line-mark" aria-hidden="true">LINE</span>
          {busy ? "กำลังเชื่อมต่อ..." : "เข้าสู่ระบบด้วย LINE"}
        </button>
        {statusMessage && <p className="login-note">{statusMessage}</p>}
      </footer>
    </main>
  );
}
