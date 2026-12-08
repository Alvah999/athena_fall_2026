"use client";

import { useRouter } from "next/navigation";
import { startTransition, useState } from "react";
import { PLAIN_COOKIE } from "@/lib/constants";

type Props = { plain: boolean };

export default function PlainModeToggle({ plain }: Props) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  function toggle() {
    const next = !plain;
    document.cookie = `${PLAIN_COOKIE}=${
      next ? "1" : "0"
    }; path=/; max-age=31536000; samesite=lax`;
    setPending(true);
    startTransition(() => {
      router.refresh();
      setPending(false);
    });
  }

  return (
    <button
      type="button"
      className="plain-toggle"
      onClick={toggle}
      aria-pressed={plain}
      disabled={pending}
    >
      {plain ? "Sketchbook version" : "Plain version"}
    </button>
  );
}
