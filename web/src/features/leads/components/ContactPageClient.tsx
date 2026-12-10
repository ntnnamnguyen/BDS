'use client';
import Link from 'next/link';
import { useRef, useState, useTransition } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, ShieldCheck } from 'lucide-react';
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

import { submitContact } from "@/features/leads/actions";
import { LeadMockControls } from "@/features/leads/components/LeadMockControls";
import {
  isTurnstileConfiguredClient,
  TurnstileWidget,
} from "@/features/leads/components/TurnstileWidget";
import type { LeadMockUiConfig } from "@/lib/mocks/leads";
import {
  trackAnalyticsEvent,
  trackAnalyticsEventOnce,
} from "@/lib/analytics/events";

interface ContactPageClientProps {
  mockConfig: LeadMockUiConfig;
}

export function ContactPageClient({ mockConfig }: ContactPageClientProps) {
  const [isPending, startTransition] = useTransition();
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileResetCounter, setTurnstileResetCounter] = useState(0);
  const turnstileEnabled = isTurnstileConfiguredClient();
  const formRef = useRef<HTMLFormElement>(null);
  const requestIdRef = useRef<string | null>(null);

  const clientAction = async (formData: FormData) => {
    requestIdRef.current ??= crypto.randomUUID();
    formData.set('clientRequestId', requestIdRef.current);
    if (turnstileToken) {
      formData.set("cf-turnstile-response", turnstileToken);
    }

    startTransition(async () => {
      try {
        const result = await submitContact(formData);

        if (result.success) {
          trackAnalyticsEvent("submit_lead", { source_page: "/contact" });
          toast.success("Thông tin của bạn đã được gửi riêng tư đến tôi.");
          requestIdRef.current = null;
          formRef.current?.reset();
        } else {
          toast.error(result.error || "Có lỗi xảy ra, vui lòng thử lại.");
        }
      } catch {
        toast.error("Không thể gửi yêu cầu lúc này. Vui lòng thử lại sau.");
      } finally {
        setTurnstileResetCounter((c) => c + 1);
      }
    });
  };

  return (
    <main className="min-h-screen bg-[#0A0A0A] text-white py-24 px-6 relative overflow-hidden">
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-luxury-bronze/5 blur-[120px] rounded-full -z-10" />

      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-20 items-start">

        <motion.div
          initial={{ opacity: 0, x: -30 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          className="space-y-12"
        >
          <div className="space-y-6">
            <h1 className="text-5xl md:text-6xl font-serif leading-tight">
              Trao đổi nhu cầu <br />
              <span className="text-[#C7AA88] italic">đầu tư</span>
            </h1>
            <p className="text-white/70 font-light text-lg max-w-md leading-relaxed">
              Gửi bối cảnh, dự án hoặc bài toán dòng tiền đang quan tâm. Thông
              tin sẽ được dùng để xác định phạm vi phân tích và phản hồi qua số
              liên hệ bạn cung cấp.
            </p>
          </div>

          <div className="space-y-6 border-t border-white/10 pt-8">
            {[
              ["01", "Gửi bối cảnh", "Mục tiêu, dự án, mức vốn hoặc vấn đề cần làm rõ."],
              ["02", "Xác định phạm vi", "Phân biệt dữ kiện sẵn có, dữ liệu cần bổ sung và giới hạn phân tích."],
              ["03", "Phản hồi qua kênh đã cung cấp", "Không hiển thị hotline hoặc social chưa được xác minh."],
            ].map(([index, title, description]) => (
              <div key={index} className="grid grid-cols-[42px_1fr] gap-4">
                <span className="font-sans text-xs tracking-[0.25em] text-[#C7AA88]">{index}</span>
                <div>
                  <h2 className="font-serif text-xl">{title}</h2>
                  <p className="mt-2 text-xs leading-relaxed text-white/70">{description}</p>
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="relative"
        >
          <div className="bg-[#111] p-8 md:p-12 border border-white/5 shadow-2xl relative z-10">
            <form
              ref={formRef}
              action={clientAction}
              className="space-y-8"
              onFocusCapture={() =>
                trackAnalyticsEventOnce("contact", "start_lead", {
                  source_page: "/contact",
                })
              }
            >
              <input type="hidden" name="sourcePath" value="/contact" />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-2">
                  <label htmlFor="contact-name" className="text-xs uppercase tracking-widest text-white/70 ml-1">Danh xưng</label>
                  <Input
                    id="contact-name"
                    name="name"
                    required
                    placeholder="Quý khách tên là..."
                    className="bg-transparent border-0 border-b border-white/10 rounded-none focus-visible:ring-0 focus-visible:border-luxury-bronze h-12 px-0 text-lg font-light transition-all text-white"
                  />
                </div>
                <div className="space-y-2">
                  <label htmlFor="contact-phone" className="text-xs uppercase tracking-widest text-white/70 ml-1">Số điện thoại (Zalo)</label>
                  <Input
                    id="contact-phone"
                    name="phone_number"
                    type="tel"
                    required
                    placeholder="090 ··· ····"
                    className="bg-transparent border-0 border-b border-white/10 rounded-none focus-visible:ring-0 focus-visible:border-luxury-bronze h-12 px-0 text-lg font-light transition-all text-white"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label htmlFor="contact-message" className="text-xs uppercase tracking-widest text-white/70 ml-1">Nội dung quan tâm</label>
                <Textarea
                  id="contact-message"
                  name="message"
                  placeholder="Yêu cầu riêng tư của bạn về dự án..."
                  className="bg-transparent border-0 border-b border-white/10 rounded-none focus-visible:ring-0 focus-visible:border-luxury-bronze min-h-[120px] px-0 text-lg font-light resize-none transition-all text-white"
                />
              </div>

              <LeadMockControls
                config={mockConfig}
                controlId="contact-lead-mock-outcome"
                theme="dark"
              />

              <TurnstileWidget
                action="contact"
                theme="dark"
                resetCounter={turnstileResetCounter}
                onTokenChange={setTurnstileToken}
              />

              <div className="flex gap-4 p-4 bg-luxury-bronze/5 border border-luxury-bronze/20 rounded-sm">
                <ShieldCheck className="w-6 h-6 text-[#C7AA88] shrink-0" />
                <p className="text-[11px] text-white/60 font-light leading-relaxed italic">
                  Thông tin được xử lý để phản hồi yêu cầu theo{' '}
                  <Link href="/privacy" className="border-b border-luxury-bronze text-white">
                    chính sách bảo mật
                  </Link>
                  . Không hệ thống truyền hoặc lưu trữ nào có thể được cam kết
                  an toàn tuyệt đối.
                </p>
              </div>

              <Button
                type="submit"
                disabled={isPending || (turnstileEnabled && !turnstileToken)}
                className="w-full bg-white hover:bg-luxury-bronze text-black hover:text-white h-16 rounded-none uppercase tracking-[0.3em] text-xs font-bold transition-all duration-500 group"
              >
                {isPending ? 'Đang gửi thông tin...' : 'Gửi yêu cầu kết nối'}
                <ArrowUpRight className="ml-2 w-4 h-4 transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" />
              </Button>
            </form>
          </div>

          <div className="absolute -top-4 -right-4 w-full h-full border border-luxury-bronze/20 -z-0" />
        </motion.div>

      </div>
    </main>
  );
}
