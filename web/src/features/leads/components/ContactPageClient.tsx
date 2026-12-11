'use client';

import Link from 'next/link';
import { useRef, useState, useTransition } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, CheckCircle2, ShieldCheck } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

import { submitContact } from '@/features/leads/actions';
import { LeadMockControls } from '@/features/leads/components/LeadMockControls';
import {
  isTurnstileConfiguredClient,
  TurnstileWidget,
} from '@/features/leads/components/TurnstileWidget';
import type { LeadMockUiConfig } from '@/lib/mocks/leads';
import {
  trackAnalyticsEvent,
  trackAnalyticsEventOnce,
} from '@/lib/analytics/events';

const CONSULTATION_TOPICS = [
  {
    id: 'legal',
    label: 'Thẩm định pháp lý dự án',
    template:
      'Tôi muốn kiểm tra hồ sơ pháp lý và tiến độ các văn bản của dự án đang quan tâm.',
  },
  {
    id: 'cashflow',
    label: 'Tính bài toán dòng tiền',
    template:
      'Tôi muốn xây dựng kịch bản dòng tiền vay/trả theo số vốn tự có và thời gian nắm giữ.',
  },
  {
    id: 'compare',
    label: 'So sánh 2–3 dự án',
    template:
      'Tôi đang phân vân giữa một vài dự án và muốn đối chiếu rủi ro, pháp lý, hiệu quả vốn.',
  },
  {
    id: 'private',
    label: 'Trao đổi riêng 1:1',
    template:
      'Tôi muốn trao đổi trực tiếp về nhu cầu tích sản / ở thực tại Hà Nội.',
  },
] as const;

type ConsultationTopicId = (typeof CONSULTATION_TOPICS)[number]['id'];

function buildStarterMessage(
  topicId?: string,
  projectName?: string,
): string {
  const matched = CONSULTATION_TOPICS.find((topic) => topic.id === topicId);
  const base = matched ? matched.template : '';
  if (projectName && base) {
    return `Dự án quan tâm: ${projectName}. ${base}`;
  }
  if (projectName) {
    return `Tôi muốn tìm hiểu sâu hơn về dự án ${projectName}.`;
  }
  return base;
}

interface ContactPageClientProps {
  mockConfig: LeadMockUiConfig;
  initialTopic?: string;
  initialProjectName?: string;
}

export function ContactPageClient({
  mockConfig,
  initialTopic,
  initialProjectName,
}: ContactPageClientProps) {
  const [isPending, startTransition] = useTransition();
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileResetCounter, setTurnstileResetCounter] = useState(0);
  const [selectedTopicId, setSelectedTopicId] = useState<ConsultationTopicId | null>(
    () =>
      CONSULTATION_TOPICS.find((item) => item.id === initialTopic)?.id ?? null,
  );
  const [messageValue, setMessageValue] = useState(() =>
    buildStarterMessage(initialTopic, initialProjectName),
  );
  const [messageEditedByUser, setMessageEditedByUser] = useState(false);

  const turnstileEnabled = isTurnstileConfiguredClient();
  const formRef = useRef<HTMLFormElement>(null);
  const requestIdRef = useRef<string | null>(null);

  const handleSelectTopic = (topicId: ConsultationTopicId) => {
    setSelectedTopicId(topicId);
    if (!messageEditedByUser || messageValue.trim().length === 0) {
      setMessageValue(buildStarterMessage(topicId, initialProjectName));
      setMessageEditedByUser(false);
    }
  };

  const clientAction = async (formData: FormData) => {
    requestIdRef.current ??= crypto.randomUUID();
    formData.set('clientRequestId', requestIdRef.current);
    if (selectedTopicId) {
      const topicLabel =
        CONSULTATION_TOPICS.find((t) => t.id === selectedTopicId)?.label ??
        selectedTopicId;
      formData.set(
        'interestData',
        JSON.stringify({
          kind: 'consultation_request',
          topic: topicLabel,
          ...(initialProjectName ? { projectName: initialProjectName } : {}),
        }),
      );
    }
    if (turnstileToken) {
      formData.set('cf-turnstile-response', turnstileToken);
    }

    startTransition(async () => {
      try {
        const result = await submitContact(formData);

        if (result.success) {
          trackAnalyticsEvent('submit_lead', { source_page: '/contact' });
          toast.success('Thông tin của bạn đã được gửi riêng tư đến tôi.');
          requestIdRef.current = null;
          formRef.current?.reset();
          setSelectedTopicId(null);
          setMessageValue('');
          setMessageEditedByUser(false);
        } else {
          toast.error(result.error || 'Có lỗi xảy ra, vui lòng thử lại.');
        }
      } catch {
        toast.error('Không thể gửi yêu cầu lúc này. Vui lòng thử lại sau.');
      } finally {
        setTurnstileResetCounter((c) => c + 1);
      }
    });
  };

  return (
    <main className="relative min-h-screen overflow-hidden bg-luxury-base px-6 pt-32 pb-24 text-luxury-ink">
      <div className="container mx-auto grid max-w-6xl grid-cols-1 items-start gap-16 lg:grid-cols-12 lg:gap-20">
        <motion.div
          initial={{ opacity: 0, x: -24 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          className="space-y-10 lg:col-span-5"
        >
          <div className="space-y-5">
            <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.22em] text-luxury-bronze">
              Kết nối riêng tư 1:1
            </p>
            <h1 className="font-serif text-4xl leading-tight text-luxury-ink md:text-6xl">
              Trao đổi nhu cầu{' '}
              <span className="italic text-luxury-bronze">đầu tư</span>
            </h1>
            <p className="max-w-md font-sans text-base font-light leading-relaxed text-luxury-stone">
              Gửi bối cảnh, dự án hoặc bài toán dòng tiền đang quan tâm. Thông
              tin sẽ được dùng để xác định phạm vi phân tích và phản hồi qua số
              liên hệ bạn cung cấp.
            </p>
          </div>

          <div className="space-y-6 border-t border-luxury-taupe/50 pt-8">
            {[
              [
                '01',
                'Gửi bối cảnh',
                'Mục tiêu, dự án, mức vốn hoặc vấn đề cần làm rõ.',
              ],
              [
                '02',
                'Xác định phạm vi',
                'Phân biệt dữ kiện sẵn có, dữ liệu cần bổ sung và giới hạn phân tích.',
              ],
              [
                '03',
                'Phản hồi qua kênh đã cung cấp',
                'Không hiển thị hotline công khai hay chuyển tiếp cho đội ngũ sales đại trà.',
              ],
            ].map(([index, title, description]) => (
              <div key={index} className="grid grid-cols-[40px_1fr] gap-4">
                <span className="font-sans text-xs font-semibold tracking-[0.2em] text-luxury-bronze">
                  {index}
                </span>
                <div>
                  <h2 className="font-serif text-xl text-luxury-ink">{title}</h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-luxury-stone">
                    {description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="relative lg:col-span-7"
        >
          <div className="relative z-10 border border-luxury-taupe/60 bg-white p-8 shadow-xl md:p-12">
            <form
              ref={formRef}
              action={clientAction}
              className="space-y-7"
              onFocusCapture={() =>
                trackAnalyticsEventOnce('contact', 'start_lead', {
                  source_page: '/contact',
                })
              }
            >
              <input type="hidden" name="sourcePath" value="/contact" />

              <div className="space-y-3">
                <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.16em] text-luxury-stone">
                  Chọn nhanh trọng tâm trao đổi (tùy chọn)
                </p>
                <div className="flex flex-wrap gap-2">
                  {CONSULTATION_TOPICS.map((topic) => {
                    const active = selectedTopicId === topic.id;
                    return (
                      <button
                        key={topic.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => handleSelectTopic(topic.id)}
                        className={`inline-flex cursor-pointer items-center gap-1.5 border px-3 py-2 font-sans text-xs transition-colors ${
                          active
                            ? 'border-luxury-ink bg-luxury-ink text-white'
                            : 'border-luxury-taupe/70 bg-luxury-base/50 text-luxury-ink hover:border-luxury-bronze hover:text-luxury-bronze'
                        }`}
                      >
                        {active && (
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>{topic.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-7 md:grid-cols-2">
                <div className="space-y-2">
                  <label
                    htmlFor="contact-name"
                    className="block font-sans text-[11px] font-semibold uppercase tracking-[0.16em] text-luxury-stone"
                  >
                    Danh xưng
                  </label>
                  <Input
                    id="contact-name"
                    name="fullName"
                    required
                    placeholder="Quý khách tên là..."
                    className="h-12 rounded-none border-0 border-b border-luxury-taupe bg-transparent px-0 text-base text-luxury-ink placeholder:text-luxury-stone/60 focus-visible:border-luxury-bronze focus-visible:ring-0"
                  />
                </div>
                <div className="space-y-2">
                  <label
                    htmlFor="contact-phone"
                    className="block font-sans text-[11px] font-semibold uppercase tracking-[0.16em] text-luxury-stone"
                  >
                    Số điện thoại (Zalo)
                  </label>
                  <Input
                    id="contact-phone"
                    name="phone"
                    type="tel"
                    required
                    placeholder="090 ··· ····"
                    className="h-12 rounded-none border-0 border-b border-luxury-taupe bg-transparent px-0 text-base text-luxury-ink placeholder:text-luxury-stone/60 focus-visible:border-luxury-bronze focus-visible:ring-0"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="contact-message"
                  className="block font-sans text-[11px] font-semibold uppercase tracking-[0.16em] text-luxury-stone"
                >
                  Nội dung quan tâm
                </label>
                <Textarea
                  id="contact-message"
                  name="message"
                  value={messageValue}
                  onChange={(event) => {
                    setMessageValue(event.target.value);
                    setMessageEditedByUser(true);
                  }}
                  placeholder="Yêu cầu riêng tư của bạn về dự án, mức vốn dự kiến hoặc vấn đề pháp lý..."
                  className="min-h-[120px] resize-none rounded-none border-0 border-b border-luxury-taupe bg-transparent px-0 text-base leading-relaxed text-luxury-ink placeholder:text-luxury-stone/60 focus-visible:border-luxury-bronze focus-visible:ring-0"
                />
              </div>

              <LeadMockControls
                config={mockConfig}
                controlId="contact-lead-mock-outcome"
                theme="light"
              />

              <TurnstileWidget
                action="contact"
                theme="light"
                resetCounter={turnstileResetCounter}
                onTokenChange={setTurnstileToken}
              />

              <div className="flex gap-3.5 border border-luxury-bronze/25 bg-luxury-base/70 p-4">
                <ShieldCheck
                  className="mt-0.5 h-5 w-5 shrink-0 text-luxury-bronze"
                  aria-hidden="true"
                />
                <p className="font-sans text-xs leading-relaxed text-luxury-stone">
                  Thông tin chỉ dùng để phản hồi yêu cầu theo{' '}
                  <Link
                    href="/privacy"
                    className="border-b border-luxury-bronze font-medium text-luxury-ink"
                  >
                    chính sách bảo mật
                  </Link>
                  . Không hệ thống truyền hoặc lưu trữ nào có thể được cam kết
                  an toàn tuyệt đối.
                </p>
              </div>

              <Button
                type="submit"
                disabled={isPending || (turnstileEnabled && !turnstileToken)}
                className="group h-14 w-full cursor-pointer rounded-none bg-luxury-ink font-sans text-xs font-semibold uppercase tracking-[0.22em] text-white transition-colors duration-300 hover:bg-luxury-bronze"
              >
                {isPending ? 'Đang gửi thông tin...' : 'Gửi yêu cầu kết nối'}
                <ArrowUpRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Button>
            </form>
          </div>
        </motion.div>
      </div>
    </main>
  );
}
