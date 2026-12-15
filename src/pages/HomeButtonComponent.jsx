import React, { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import "./../css/all.css";

const API = "https://iranaserviceapp.ir/test/api";
const VAPID_PUBLIC_KEY = "BFUqldICHE8EiK8q3zrCs32I9kBCVmBABBG7_P43CBgHZNujgc-GHyGjPhQo6TP_UjReRXy78UWiAOclgrfAUvc";

function urlBase64ToUint8Array(base64String) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding)
    .replace(/-/g, "+")
    .replace(/_/g, "/");

  const rawData = window.atob(base64);
  return Uint8Array.from(rawData, char => char.charCodeAt(0));
}

function HomeButtonComponent() {
  const location = useLocation();
  const token = localStorage.getItem("token");

  const [showNotificationQuestion, setShowNotificationQuestion] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const hiddenPaths = [
    "/login",
    "/welcome",
    "/verify-code",
    "/register"
  ];

  useEffect(() => {
    if (!token || location.pathname !== "/") return;

    const userId = localStorage.getItem("user_id");

    if (
      "Notification" in window &&
      Notification.permission === "default" &&
      localStorage.getItem(`notificationQuestionAsked_${userId}`) !== "1"
    ) {
      setShowNotificationQuestion(true);
    }
  }, [token, location.pathname]);

  const enableNotifications = async () => {
    setSaving(true);
    setMessage("");

    try {
      if (
        !("Notification" in window) ||
        !("serviceWorker" in navigator) ||
        !("PushManager" in window)
      ) {
        throw new Error("مرورگر شما از نوتیفیکیشن پشتیبانی نمی‌کند.");
      }

      if (!token) {
        throw new Error("ابتدا وارد حساب کاربری خود شوید.");
      }

      const permission = await Notification.requestPermission();

      if (permission !== "granted") {
        throw new Error("اجازه نمایش نوتیفیکیشن داده نشد.");
      }

      const registration = await navigator.serviceWorker.register(
        "/service-worker.js"
      );

      let subscription = await registration.pushManager.getSubscription();

      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY)
        });
      }

      const response = await fetch(`${API}/push-subscription`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
          "Content-Type": "application/json"
        },
        body: JSON.stringify(subscription)
      });

      const result = await response.json();

      if (!response.ok || result.status !== "1") {
        throw new Error(result.message || "ذخیره اشتراک ناموفق بود.");
      }

      const userId = localStorage.getItem("user_id");
      localStorage.setItem(`notificationQuestionAsked_${userId}`, "1");

      setShowNotificationQuestion(false);
      setMessage("نوتیفیکیشن با موفقیت فعال شد.");
    } catch (error) {
      console.error(error);
      setMessage(error.message || "فعال‌سازی نوتیفیکیشن ناموفق بود.");
    } finally {
      setSaving(false);
    }
  };

  const declineNotifications = () => {
    const userId = localStorage.getItem("user_id");

    localStorage.setItem(`notificationQuestionAsked_${userId}`, "1");
    setShowNotificationQuestion(false);
  };

  if (hiddenPaths.includes(location.pathname)) {
    return null;
  }

  return (
    <>
      {showNotificationQuestion && (
        <div style={boxStyle}>
          <p>آیا می‌خواهی اعلان درخواست‌های جدید را دریافت کنی؟</p>

          <div style={buttonsStyle}>
            <button
              onClick={enableNotifications}
              disabled={saving}
            >
              {saving ? "در حال فعال‌سازی..." : "بله، فعال کن"}
            </button>

            <button
              onClick={declineNotifications}
              disabled={saving}
            >
              فعلاً نه
            </button>
          </div>

          {message && <p>{message}</p>}
        </div>
      )}
    </>
  );
}

const boxStyle = {
  position: "fixed",
  top: "55px",
  left: "10px",
  zIndex: 10001,
  background: "#fff",
  color: "#222",
  padding: "15px",
  borderRadius: "10px",
  boxShadow: "0 3px 15px #0003",
  direction: "rtl",
  maxWidth: "280px"
};

const buttonsStyle = {
  display: "flex",
  gap: "8px"
};

export default HomeButtonComponent;
