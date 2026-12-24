"use client";

import Image from "next/image";
import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useLiff } from "@/app/components/liff-provider";
import {
  ApiError,
  clearAuthToken,
  getAuthToken,
  getUserProfile,
  updateUserProfile,
  UserProfile,
} from "@/app/lib/backend";

const navigationItems = [
  { icon: "home", label: "หน้าแรก" },
  { icon: "grid_view", label: "จัดการแปลง" },
  { icon: "compost", label: "สูตรปุ๋ย" },
  { icon: "forum", label: "แชตบอต" },
  { icon: "settings", label: "การตั้งค่า", active: true },
];

export default function ProfilePage() {
  const router = useRouter();
  const { lineProfile } = useLiff();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [draft, setDraft] = useState({ name: "", email: "", phone_number: "" });
  const [pictureFailed, setPictureFailed] = useState(false);

  useEffect(() => {
    const token = getAuthToken();
    if (!token) {
      router.replace("/");
      return;
    }

    let active = true;
    getUserProfile(token)
      .then((user) => {
        if (!active) return;
        setProfile(user);
      })
      .catch((cause: unknown) => {
        if (!active) return;
        if (cause instanceof ApiError && (cause.status === 401 || cause.status === 403)) {
          clearAuthToken();
          router.replace("/");
          return;
        }
        setError(cause instanceof Error ? cause.message : "โหลดข้อมูลโปรไฟล์ไม่สำเร็จ");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [router]);

  function startEditing() {
    if (!profile) return;
    setDraft({
      name: profile.name,
      email: profile.email,
      phone_number: profile.phone_number,
    });
    setEditError(null);
    setEditing(true);
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const token = getAuthToken();
    if (!token) {
      clearAuthToken();
      router.replace("/");
      return;
    }

    const updatedDetails = {
      name: draft.name.trim(),
      email: draft.email.trim(),
      phone_number: draft.phone_number.trim(),
    };
    setSaving(true);
    setEditError(null);
    try {
      await updateUserProfile(token, updatedDetails);
      setProfile((current) => current ? { ...current, ...updatedDetails } : current);
      setEditing(false);
    } catch (cause) {
      if (cause instanceof ApiError && (cause.status === 401 || cause.status === 403)) {
        clearAuthToken();
        router.replace("/");
        return;
      }
      setEditError(cause instanceof Error ? cause.message : "บันทึกข้อมูลไม่สำเร็จ");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="app-frame profile-page">
      <div className="profile-content">
        {profile && (
          <p className="demo-banner" role="status">
            โหลดข้อมูลโปรไฟล์จาก backend แล้ว
          </p>
        )}
        {loading && <p className="status-message" role="status">กำลังโหลดข้อมูลโปรไฟล์...</p>}
        {error && (
          <div className="profile-error" role="alert">
            <p>{error}</p>
            <button className="button button-outline" type="button" onClick={() => window.location.reload()}>
              ลองอีกครั้ง
            </button>
          </div>
        )}
        {profile && (
          <>
            <section className="profile-hero">
              {lineProfile?.pictureUrl && !pictureFailed ? (
                <Image
                  src={lineProfile.pictureUrl}
                  alt={`รูปโปรไฟล์ LINE ของ ${profile.name}`}
                  width={64}
                  height={64}
                  className="farmer-avatar profile-avatar"
                  unoptimized
                  onError={() => setPictureFailed(true)}
                />
              ) : (
                <span className="farmer-avatar profile-avatar avatar-empty" role="img" aria-label="ไม่มีรูปโปรไฟล์ LINE" />
              )}
              <div className="profile-hero-copy">
                <h1>{profile.name}</h1>
                <span className="connected-badge">
                  <span aria-hidden="true">✓</span>
                  เชื่อมต่อ LINE แล้ว
                </span>
              </div>
            </section>

            {editing ? (
              <form className="profile-card profile-edit-form" onSubmit={handleSave}>
                <h2>แก้ไขข้อมูลส่วนตัว</h2>
                <label className="field">
                  <span>ชื่อ-นามสกุล</span>
                  <span className="input-wrap">
                    <span className="field-icon" aria-hidden="true">person</span>
                    <input
                      autoComplete="name"
                      required
                      value={draft.name}
                      onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))}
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
                      value={draft.email}
                      onChange={(event) => setDraft((current) => ({ ...current, email: event.target.value }))}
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
                      value={draft.phone_number}
                      onChange={(event) => setDraft((current) => ({ ...current, phone_number: event.target.value }))}
                    />
                  </span>
                </label>
                {editError && <p className="form-message error-message" role="alert">{editError}</p>}
                <div className="profile-edit-actions">
                  <button className="button button-outline" type="button" onClick={() => setEditing(false)} disabled={saving}>
                    ยกเลิก
                  </button>
                  <button className="button button-primary" type="submit" disabled={saving}>
                    {saving ? "กำลังบันทึก..." : "บันทึก"}
                  </button>
                </div>
              </form>
            ) : (
              <>
                <section className="profile-card" aria-labelledby="profile-heading">
                  <h2 id="profile-heading">ข้อมูลส่วนตัว</h2>
                  <ProfileRow icon="person" label="ชื่อ-นามสกุล" value={profile.name} />
                  <ProfileRow icon="mail" label="อีเมล" value={profile.email} />
                  <ProfileRow icon="call" label="เบอร์โทรศัพท์" value={profile.phone_number} />
                </section>

                <button className="button button-outline edit-profile-button" type="button" onClick={startEditing}>
                  <span className="material-symbol" aria-hidden="true">edit</span>
                  แก้ไขข้อมูลส่วนตัว
                </button>
              </>
            )}
          </>
        )}
      </div>

      <nav className="bottom-navigation" aria-label="เมนูหลัก">
        {navigationItems.map((item) => (
          <span className={`navigation-item${item.active ? " active" : ""}`} key={item.label} aria-current={item.active ? "page" : undefined}>
            <span className="navigation-icon" aria-hidden="true">{item.icon}</span>
            <span>{item.label}</span>
          </span>
        ))}
      </nav>
    </main>
  );
}

function ProfileRow({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <div className="profile-row">
      <span className="profile-row-icon" aria-hidden="true">{icon}</span>
      <span className="profile-row-copy">
        <span className="profile-row-label">{label}</span>
        <span className="profile-row-value">{value}</span>
      </span>
    </div>
  );
}
