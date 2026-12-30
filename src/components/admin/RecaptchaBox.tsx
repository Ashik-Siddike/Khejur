"use client";

import { useEffect, useRef } from "react";

interface GrecaptchaApi {
  ready: (cb: () => void) => void;
  render: (
    container: HTMLElement,
    params: {
      sitekey: string;
      theme?: "light" | "dark";
      callback?: (token: string) => void;
      "expired-callback"?: () => void;
      "error-callback"?: () => void;
    }
  ) => number;
  reset: (widgetId?: number) => void;
}

declare global {
  interface Window {
    grecaptcha?: GrecaptchaApi;
    __mcRecaptchaCallbacks?: Array<() => void>;
    __mcRecaptchaOnLoad?: () => void;
  }
}

interface RecaptchaBoxProps {
  siteKey: string;
  resetKey: number;
  onChange: (token: string) => void;
}

export function RecaptchaBox({ siteKey, resetKey, onChange }: RecaptchaBoxProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<number | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    if (!siteKey || !containerRef.current) return;
    let cancelled = false;

    const mountWidget = () => {
      if (cancelled || !containerRef.current || widgetIdRef.current !== null) return;
      if (!window.grecaptcha?.render) return;
      window.grecaptcha.ready(() => {
        if (cancelled || !containerRef.current || widgetIdRef.current !== null) return;
        widgetIdRef.current = window.grecaptcha!.render(containerRef.current, {
          sitekey: siteKey,
          theme: "light",
          callback: (token: string) => onChangeRef.current(token),
          "expired-callback": () => onChangeRef.current(""),
          "error-callback": () => onChangeRef.current(""),
        });
      });
    };

    if (window.grecaptcha?.render) {
      mountWidget();
    } else {
      window.__mcRecaptchaCallbacks = window.__mcRecaptchaCallbacks || [];
      window.__mcRecaptchaCallbacks.push(mountWidget);

      if (!window.__mcRecaptchaOnLoad) {
        window.__mcRecaptchaOnLoad = () => {
          const queue = window.__mcRecaptchaCallbacks || [];
          window.__mcRecaptchaCallbacks = [];
          queue.forEach((fn) => fn());
        };
      }

      if (!document.getElementById("mc-recaptcha-script")) {
        const script = document.createElement("script");
        script.id = "mc-recaptcha-script";
        script.src =
          "https://www.google.com/recaptcha/api.js?onload=__mcRecaptchaOnLoad&render=explicit";
        script.async = true;
        script.defer = true;
        document.head.appendChild(script);
      }
    }

    return () => {
      cancelled = true;
    };
  }, [siteKey]);

  useEffect(() => {
    if (resetKey === 0) return;
    if (widgetIdRef.current !== null && window.grecaptcha?.reset) {
      try {
        window.grecaptcha.reset(widgetIdRef.current);
      } catch {
        // ignore if widget detached
      }
    }
  }, [resetKey]);

  if (!siteKey) return null;

  return (
    <div className="flex justify-center py-1 overflow-x-auto">
      <div ref={containerRef} />
    </div>
  );
}
