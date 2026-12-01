"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";

type RazorpayCheckoutResponse = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

declare global {
  interface Window {
    Razorpay?: new (options: {
      key: string;
      amount: number;
      currency: string;
      name: string;
      description: string;
      order_id: string;
      handler: (response: RazorpayCheckoutResponse) => void;
      modal?: { ondismiss?: () => void };
      theme?: { color: string };
    }) => { open: () => void };
  }
}

export type PromotionPackage = {
  id: string;
  key: string;
  name: string;
  duration_days: number;
  price_paise: number;
  display_order: number;
};

export function PromotionCheckout({
  advertisementId,
  advertisementTitle,
  packages,
}: {
  advertisementId: string;
  advertisementTitle: string;
  packages: PromotionPackage[];
}) {
  const showToast = useToast();
  const [scriptReady, setScriptReady] = useState(false);
  const [selected, setSelected] = useState(packages.find((item) => item.key !== "free")?.key ?? "");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (document.querySelector('script[data-razorpay-checkout="true"]')) {
      queueMicrotask(() => setScriptReady(Boolean(window.Razorpay)));
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.dataset.razorpayCheckout = "true";
    script.onload = () => setScriptReady(true);
    document.body.appendChild(script);
  }, []);

  async function checkout() {
    if (!selected) return;
    setPending(true);
    try {
      const orderResponse = await fetch("/api/promotions/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ advertisementId, packageKey: selected }),
      });
      const order = await orderResponse.json() as {
        error?: string;
        keyId?: string;
        orderId?: string;
        amount?: number;
        currency?: string;
        paymentId?: string;
      };
      if (!orderResponse.ok || !order.orderId || !order.keyId || !order.paymentId) {
        throw new Error(order.error || "Payment order could not be created.");
      }
      if (!window.Razorpay) throw new Error("Razorpay Checkout could not be loaded.");

      const checkoutInstance = new window.Razorpay({
        key: order.keyId,
        amount: order.amount ?? 0,
        currency: order.currency ?? "INR",
        name: "Marketly",
        description: `Promote ${advertisementTitle}`,
        order_id: order.orderId,
        theme: { color: "#386B55" },
        handler: async (response) => {
          try {
            const verifyResponse = await fetch("/api/promotions/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ ...response, paymentId: order.paymentId }),
            });
            const verification = await verifyResponse.json() as { error?: string; verified?: boolean };
            if (!verifyResponse.ok || !verification.verified) {
              throw new Error(verification.error || "Payment could not be verified.");
            }
            showToast({ message: "Promotion activated.", tone: "success" });
            window.location.reload();
          } catch (caught) {
            showToast({
              message: caught instanceof Error ? caught.message : "Payment verification failed.",
              tone: "error",
            });
          }
        },
        modal: {
          ondismiss: () => setPending(false),
        },
      });
      checkoutInstance.open();
    } catch (caught) {
      showToast({
        message: caught instanceof Error ? caught.message : "Checkout could not be started.",
        tone: "error",
      });
      setPending(false);
    }
  }

  return (
    <section className="rounded-2xl border border-border bg-white p-5">
      <h2 className="font-heading text-lg font-semibold">Promote this advertisement</h2>
      <p className="mt-1 text-sm leading-6 text-muted">
        Choose a paid featured placement. Promotion is activated only after server-side payment verification.
      </p>
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        {packages.filter((item) => item.key !== "free").map((item) => (
          <button
            aria-pressed={selected === item.key}
            className={`rounded-2xl border p-4 text-left ${selected === item.key ? "border-accent bg-[#edf2ed]" : "border-border"}`}
            key={item.id}
            onClick={() => setSelected(item.key)}
            type="button"
          >
            <span className="block font-heading text-sm font-semibold">{item.name}</span>
            <span className="mt-1 block text-xs text-muted">{item.duration_days} days</span>
            <span className="mt-3 block font-heading text-lg font-semibold">₹{(item.price_paise / 100).toLocaleString("en-IN")}</span>
          </button>
        ))}
      </div>
      <Button className="mt-5 w-full" disabled={!scriptReady || pending || !selected} onClick={checkout}>
        {!scriptReady ? "Loading checkout…" : pending ? "Preparing payment…" : "Pay and promote"}
      </Button>
    </section>
  );
}
