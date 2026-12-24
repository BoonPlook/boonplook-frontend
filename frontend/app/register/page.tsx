"use client";

import Image from "next/image";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { useLiff } from "@/app/components/liff-provider";
import { registerWithLine, saveAuthToken } from "@/app/lib/backend";

export default function RegisterPage() {
  const router = useRouter();
  const { isReady, lineUserId, lineIdToken, lineProfile, error: liffError, login } = useLiff();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pictureFailed, setPictureFailed] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!lineUserId || !lineIdToken || !lineProfile) {
      setError("กรุณาเข้าสู่ระบบด้วย LINE ก่อนสมัครสมาชิก");
      return;
    }

    setBusy(true);
    try {
      const token = await registerWithLine(
        {
          line_user_id: lineUserId,
          name: name.trim(),
          email: email.trim(),
          phone_number: phoneNumber.trim(),
        },
        lineIdToken,
      );
      saveAuthToken(token);
      router.replace("/profile");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "สมัครสมาชิกไม่สำเร็จ");
    } finally {
      setBusy(false);
    }
  }

  async function handleLineLogin() {
    setError(null);
    try {
      await login();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "ไม่สามารถเชื่อมต่อ LINE ได้");
    }
  }

  return (
    <main className="app-frame register-page">
      <div className="register-body">
        <header className="register-header">
          <div className="avatar-check">
            {lineProfile?.pictureUrl && !pictureFailed ? (
              <Image
                src={lineProfile.pictureUrl}
                alt={`รูปโปรไฟล์ LINE ของ ${lineProfile.displayName}`}
                width={96}
                height={96}
                className="farmer-avatar register-avatar"
                unoptimized
                onError={() => setPictureFailed(true)}
                priority
              />
            ) : (
              <span className="farmer-avatar register-avatar avatar-empty" role="img" aria-label="ไม่มีรูปโปรไฟล์ LINE" />
            )}
            {lineUserId && <span className="verified-check" aria-label="เชื่อมต่อบัญชี LINE แล้ว">✓</span>}
          </div>
          <h1>สมัครสมาชิก</h1>
          <p>กรุณากรอกข้อมูลจริงเพื่อเริ่มใช้งาน</p>
        </header>

        {lineProfile && (
          <p className="demo-banner" role="status">
            เชื่อมต่อ LINE แล้ว: ข้อมูลที่กรอกจะถูกส่งไป backend เพื่อสมัครสมาชิก
          </p>
        )}

        <section className="register-card" aria-label="ข้อมูลสมัครสมาชิก">
          <form className="register-form" id="register-form" onSubmit={handleSubmit}>
            <label className="field">
              <span>ชื่อ-นามสกุลจริง</span>
              <span className="input-wrap">
                <span className="field-icon" aria-hidden="true">person</span>
                <input
                  autoComplete="name"
                  required
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="เช่น สมชาย ใจดี"
                />
              </span>
            </label>
            <label className="field">
              <span>อีเมล</span>
              <span className="input-wrap">
                <span className="field-icon" aria-hidden="true">mail</span>
                <input
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="somchai@example.co.th"
                />
              </span>
            </label>
            <label className="field">
              <span>เบอร์โทรศัพท์</span>
              <span className="input-wrap">
                <span className="field-icon" aria-hidden="true">call</span>
                <input
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  required
                  value={phoneNumber}
                  onChange={(event) => setPhoneNumber(event.target.value)}
                  placeholder="081-234-5678"
                />
              </span>
            </label>

            {(error || liffError) && (
              <p className="form-message error-message" role="alert">{error || liffError}</p>
            )}

            {!lineUserId && (
              <button className="button button-outline" type="button" onClick={handleLineLogin} disabled={!isReady || busy}>
                {isReady ? "เชื่อมต่อบัญชี LINE" : "กำลังเชื่อมต่อ LINE..."}
              </button>
            )}
          </form>
        </section>
      </div>
      <footer className="register-footer">
        <button className="button button-primary" type="submit" form="register-form" disabled={!lineUserId || busy}>
          {busy ? "กำลังบันทึก..." : "บันทึกและเริ่มใช้งาน"}
        </button>
      </footer>
    </main>
  );
}
