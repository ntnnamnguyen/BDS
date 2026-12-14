'use client';

import Link from 'next/link';
import { useTheme } from 'next-themes';
import { useRef, useState, useTransition } from 'react';
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  MessageCircle,
  PhoneCall,
  ShieldCheck,
} from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { submitContact } from '@/features/leads/actions';
import { LeadMockControls } from '@/features/leads/components/LeadMockControls';
import { ProjectWatchlistWidget } from '@/features/leads/components/ProjectWatchlistWidget';
import {
  isTurnstileConfiguredClient,
  TurnstileWidget,
} from '@/features/leads/components/TurnstileWidget';
import { PREFERRED_CALL_WINDOWS } from '@/features/leads/schemas';
import {
  trackAnalyticsEvent,
  trackAnalyticsEventOnce,
} from '@/lib/analytics/events';
import type { LeadMockUiConfig } from '@/lib/mocks/leads';
import { useHasMounted } from '@/lib/use-has-mounted';
import { cn } from '@/lib/utils';

const CONSULTATION_TOPICS = [
  {
    id: 'legal',
    label: 'Thẩm định 6 mốc pháp lý',
    template:
      'Tôi muốn kiểm tra văn bản pháp lý gốc và các điều kiện cần lưu ý của dự án đang cân nhắc.',
  },
  {
    id: 'cashflow',
    label: 'Tính Stress-Test dòng tiền',
    template:
      'Tôi muốn tính bài toán dòng tiền vay/trả sau khi hết ân hạn 0% và mức bù sau thuê Expat.',
  },
  {
    id: 'compare',
    label: 'So sánh 2–3 dự án Tây Hồ',
    template:
      'Tôi đang phân vân giữa một vài dự án tại Starlake / Ciputra và muốn đối chiếu rủi ro, pháp lý, đơn giá.',
  },
  {
    id: 'private',
    label: 'Trao đổi riêng 1-1',
    template:
      'Tôi muốn trao đổi trực tiếp về tầm tài chính và phương án tích sản phù hợp.',
  },
] as const;

type ConsultationTopicId = (typeof CONSULTATION_TOPICS)[number]['id'];
type ContactChannelPreference = 'ZALO_PDF_ONLY' | 'CALL_SCHEDULED';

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

interface WatchlistProjectOption {
  id: string;
  name: string;
  slug: string;
}

interface ContactPageClientProps {
  mockConfig: LeadMockUiConfig;
  initialTopic?: string;
  initialProjectName?: string;
  watchlistProjects?: readonly WatchlistProjectOption[];
}

export function ContactPageClient({
  mockConfig,
  initialTopic,
  initialProjectName,
  watchlistProjects = [],
}: ContactPageClientProps) {
  const { resolvedTheme } = useTheme();
  const hasMounted = useHasMounted();
  const [isPending, startTransition] = useTransition();
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileResetCounter, setTurnstileResetCounter] = useState(0);
  const [selectedTopicId, setSelectedTopicId] =
    useState<ConsultationTopicId | null>(
      () =>
        CONSULTATION_TOPICS.find((item) => item.id === initialTopic)?.id ?? null,
    );
  const [contactChannel, setContactChannel] =
    useState<ContactChannelPreference>('ZALO_PDF_ONLY');
  const [callWindow, setCallWindow] = useState<string>(PREFERRED_CALL_WINDOWS[1]);
  const [messageValue, setMessageValue] = useState(() =>
    buildStarterMessage(initialTopic, initialProjectName),
  );
  const [messageEditedByUser, setMessageEditedByUser] = useState(false);
  const [watchlistProjectId, setWatchlistProjectId] = useState<string>(
    watchlistProjects[0]?.id ?? '',
  );

  const turnstileEnabled = isTurnstileConfiguredClient();
  const formRef = useRef<HTMLFormElement>(null);
  const requestIdRef = useRef<string | null>(null);

  const selectedWatchlistProject =
    watchlistProjects.find((p) => p.id === watchlistProjectId) ??
    watchlistProjects[0] ??
    null;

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

    const topicLabel = selectedTopicId
      ? (CONSULTATION_TOPICS.find((t) => t.id === selectedTopicId)?.label ??
        selectedTopicId)
      : undefined;

    formData.set(
      'interestData',
      JSON.stringify({
        kind: 'consultation_request',
        preferredContactChannel: contactChannel,
        ...(contactChannel === 'CALL_SCHEDULED'
          ? { preferredCallWindow: callWindow }
          : {}),
        ...(topicLabel ? { topic: topicLabel } : {}),
        ...(initialProjectName ? { projectName: initialProjectName } : {}),
      }),
    );

    if (turnstileToken) {
      formData.set('cf-turnstile-response', turnstileToken);
    }

    startTransition(async () => {
      try {
        const result = await submitContact(formData);

        if (result.success) {
          trackAnalyticsEvent('submit_lead', { source_page: '/contact' });
          toast.success(
            contactChannel === 'ZALO_PDF_ONLY'
              ? 'Đã ghi nhận! Tôi sẽ gửi file PDF bảng tính qua Zalo và tuyệt đối không gọi làm phiền.'
              : `Đã ghi nhận lịch hẹn trao đổi 15 phút (${callWindow}).`,
          );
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

  const turnstileTheme =
    hasMounted && resolvedTheme === 'dark' ? 'dark' : 'light';

  return (
    <main className="min-h-screen bg-tlc-canvas py-10 text-tlc-ink sm:py-14">
      <div className="mx-auto max-w-7xl space-y-12 px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
          {/* Cột trái: Quyền kiểm soát kênh liên hệ & Cam kết 24h */}
          <div className="space-y-8 lg:col-span-5">
            <div className="space-y-3">
              <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-pine">
                Trao đổi 1-1 · Không chào mời làm phiền
              </p>
              <h1 className="font-heading text-3xl font-bold leading-tight text-tlc-ink sm:text-4xl">
                Gửi bài toán tài chính của anh/chị
              </h1>
              <p className="text-sm leading-relaxed text-tlc-body sm:text-[15px]">
                Tôi phản hồi trong 24 giờ làm việc bằng bảng tính Stress-Test
                dòng tiền và ghi chú 6 mốc pháp lý cho đúng dự án Starlake,
                Ciputra anh/chị đang cân nhắc.
              </p>
            </div>

            <div className="space-y-4 rounded-[10px] border border-tlc-border bg-tlc-surface p-6">
              <h2 className="text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-pine">
                Anh/chị sẽ nhận được gì trong 24h?
              </h2>
              {[
                [
                  '01',
                  'File bảng tính Stress-Test cá nhân hóa',
                  'Tính chính xác dòng tiền 3 mức lãi suất (8,5% · 11% · 12,5%) theo đúng vốn tự có của gia đình.',
                ],
                [
                  '02',
                  'Đối chiếu 6 mốc pháp lý mới nhất',
                  'Kiểm tra tình trạng GPXD, văn bản đủ ĐK bán hoặc tiến độ cấp Sổ hồng/Sổ đỏ thực tế.',
                ],
                [
                  '03',
                  'Danh sách điểm trừ cần kiểm tra khi đi xem nhà',
                  'Lưu ý thực tế về tiếng ồn mặt đường, hướng nắng Tây, mật độ thang máy và chi phí vận hành ẩn.',
                ],
              ].map(([index, title, description]) => (
                <div
                  key={index}
                  className="grid grid-cols-[32px_1fr] gap-3 border-t border-tlc-border pt-4 first:border-t-0 first:pt-0"
                >
                  <span className="font-mono text-xs font-bold text-tlc-pine">
                    {index}
                  </span>
                  <div>
                    <h3 className="font-heading text-base font-semibold text-tlc-ink">
                      {title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-tlc-body">
                      {description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Cột phải: Form chính */}
          <div className="lg:col-span-7">
            <div className="rounded-[10px] border border-tlc-border bg-tlc-elevated p-6 sm:p-8">
              <form
                ref={formRef}
                action={clientAction}
                className="space-y-6"
                onFocusCapture={() =>
                  trackAnalyticsEventOnce('contact', 'start_lead', {
                    source_page: '/contact',
                  })
                }
              >
                <input type="hidden" name="sourcePath" value="/contact" />

                {/* Kênh phản hồi ưu tiên — chuẩn Penpot M05 & Page 04 */}
                <fieldset className="space-y-2.5">
                  <legend className="text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-muted">
                    Hình thức phản hồi mong muốn *
                  </legend>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setContactChannel('ZALO_PDF_ONLY')}
                      aria-pressed={contactChannel === 'ZALO_PDF_ONLY'}
                      className={cn(
                        'flex cursor-pointer items-start gap-3 rounded-[8px] border p-3.5 text-left transition-colors',
                        contactChannel === 'ZALO_PDF_ONLY'
                          ? 'border-tlc-pine bg-tlc-pine-tint text-tlc-ink'
                          : 'border-tlc-border bg-tlc-surface text-tlc-body hover:border-tlc-pine',
                      )}
                    >
                      <MessageCircle
                        className={cn(
                          'mt-0.5 h-4 w-4 shrink-0',
                          contactChannel === 'ZALO_PDF_ONLY'
                            ? 'text-tlc-pine'
                            : 'text-tlc-muted',
                        )}
                        aria-hidden="true"
                      />
                      <span>
                        <strong className="block text-xs font-semibold text-tlc-ink">
                          Chỉ gửi VAT &amp; PDF qua Zalo
                        </strong>
                        <span className="mt-0.5 block text-[11px] text-tlc-muted">
                          Cam kết không gọi điện thoại
                        </span>
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setContactChannel('CALL_SCHEDULED')}
                      aria-pressed={contactChannel === 'CALL_SCHEDULED'}
                      className={cn(
                        'flex cursor-pointer items-start gap-3 rounded-[8px] border p-3.5 text-left transition-colors',
                        contactChannel === 'CALL_SCHEDULED'
                          ? 'border-tlc-pine bg-tlc-pine-tint text-tlc-ink'
                          : 'border-tlc-border bg-tlc-surface text-tlc-body hover:border-tlc-pine',
                      )}
                    >
                      <PhoneCall
                        className={cn(
                          'mt-0.5 h-4 w-4 shrink-0',
                          contactChannel === 'CALL_SCHEDULED'
                            ? 'text-tlc-pine'
                            : 'text-tlc-muted',
                        )}
                        aria-hidden="true"
                      />
                      <span>
                        <strong className="block text-xs font-semibold text-tlc-ink">
                          Hẹn gọi 15 phút theo khung giờ
                        </strong>
                        <span className="mt-0.5 block text-[11px] text-tlc-muted">
                          Đúng giờ anh/chị rảnh
                        </span>
                      </span>
                    </button>
                  </div>

                  {contactChannel === 'CALL_SCHEDULED' && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <span className="text-xs text-tlc-muted">Khung giờ:</span>
                      {PREFERRED_CALL_WINDOWS.map((slot) => (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => setCallWindow(slot)}
                          className={cn(
                            'cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                            callWindow === slot
                              ? 'border-tlc-pine bg-tlc-pine text-tlc-pine-on'
                              : 'border-tlc-border bg-tlc-surface text-tlc-body hover:border-tlc-pine',
                          )}
                        >
                          {slot}
                        </button>
                      ))}
                    </div>
                  )}
                </fieldset>

                {/* Trọng tâm trao đổi */}
                <div className="space-y-2.5">
                  <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-muted">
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
                          className={cn(
                            'inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] border px-3 py-2 text-xs font-medium transition-colors',
                            active
                              ? 'border-tlc-pine bg-tlc-pine text-tlc-pine-on'
                              : 'border-tlc-border bg-tlc-surface text-tlc-body hover:border-tlc-pine hover:text-tlc-pine',
                          )}
                        >
                          {active && (
                            <CheckCircle2
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          )}
                          <span>{topic.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="contact-name"
                      className="block text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-muted"
                    >
                      Họ tên / Danh xưng *
                    </label>
                    <Input
                      id="contact-name"
                      name="fullName"
                      required
                      placeholder="Ví dụ: Nguyễn Minh Tuấn"
                      className="h-11 rounded-[6px] border-tlc-border bg-tlc-canvas px-3 text-sm text-tlc-ink placeholder:text-tlc-muted focus-visible:border-tlc-pine focus-visible:ring-0"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label
                      htmlFor="contact-phone"
                      className="block text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-muted"
                    >
                      Số điện thoại / Zalo *
                    </label>
                    <Input
                      id="contact-phone"
                      name="phone"
                      type="tel"
                      required
                      placeholder="090 ··· ····"
                      className="h-11 rounded-[6px] border-tlc-border bg-tlc-canvas px-3 text-sm tabular-nums text-tlc-ink placeholder:text-tlc-muted focus-visible:border-tlc-pine focus-visible:ring-0"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="contact-message"
                    className="block text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-muted"
                  >
                    Bối cảnh &amp; Câu hỏi cụ thể
                  </label>
                  <Textarea
                    id="contact-message"
                    name="message"
                    value={messageValue}
                    onChange={(event) => {
                      setMessageValue(event.target.value);
                      setMessageEditedByUser(true);
                    }}
                    placeholder="Ví dụ: Đang cân nhắc 3PN Starlake The Prime (~22 tỷ) hoặc Biệt thự Ciputra Khu K, muốn tính dòng tiền vay 50% và check tiến độ sổ hồng..."
                    className="min-h-[115px] resize-none rounded-[6px] border-tlc-border bg-tlc-canvas p-3 text-sm leading-relaxed text-tlc-ink placeholder:text-tlc-muted focus-visible:border-tlc-pine focus-visible:ring-0"
                  />
                </div>

                <LeadMockControls
                  config={mockConfig}
                  controlId="contact-lead-mock-outcome"
                  theme={turnstileTheme}
                />

                <TurnstileWidget
                  action="contact"
                  theme={turnstileTheme}
                  resetCounter={turnstileResetCounter}
                  onTokenChange={setTurnstileToken}
                />

                <div className="flex gap-3 rounded-[8px] border border-tlc-pine-border bg-tlc-pine-tint p-3.5">
                  <ShieldCheck
                    className="mt-0.5 h-4 w-4 shrink-0 text-tlc-pine"
                    aria-hidden="true"
                  />
                  <p className="text-xs leading-relaxed text-tlc-ink">
                    Cam kết minh bạch: Chỉ gửi tài liệu qua kênh anh/chị chọn theo{' '}
                    <Link
                      href="/privacy"
                      className="font-semibold text-tlc-pine underline underline-offset-4"
                    >
                      chính sách bảo mật
                    </Link>
                    . Tuyệt đối không bán data hay gọi điện làm phiền.
                  </p>
                </div>

                <Button
                  type="submit"
                  disabled={isPending || (turnstileEnabled && !turnstileToken)}
                  className="h-11 w-full cursor-pointer rounded-[6px] bg-tlc-pine text-sm font-semibold text-tlc-pine-on transition-colors hover:bg-tlc-pine-hover"
                >
                  {isPending
                    ? 'Đang gửi yêu cầu...'
                    : 'Gửi yêu cầu thẩm định 1-1'}
                  <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                </Button>
              </form>
            </div>
          </div>
        </div>

        {/* Khối Theo dõi thụ động (Watchlist) dưới trang Contact — khớp Penpot M05 */}
        {selectedWatchlistProject && (
          <section
            aria-labelledby="contact-watchlist-heading"
            className="rounded-[10px] border border-tlc-border bg-tlc-surface p-6 sm:p-8"
          >
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              <div className="space-y-3 lg:col-span-5">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-pine">
                  <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                  Chế độ theo dõi thụ động (Watchlist)
                </p>
                <h2
                  id="contact-watchlist-heading"
                  className="font-heading text-2xl font-semibold text-tlc-ink"
                >
                  Chưa cần tư vấn ngay? Đăng ký theo dõi biến động dự án
                </h2>
                <p className="text-sm leading-relaxed text-tlc-body">
                  Chỉ nhận thông báo khi dự án có bảng giá VAT mới, bổ sung văn
                  bản pháp lý 6 mốc hoặc ảnh công trường hàng quý.
                </p>

                {watchlistProjects.length > 1 && (
                  <div className="pt-2">
                    <label
                      htmlFor="contact-watchlist-project"
                      className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-muted"
                    >
                      Chọn dự án muốn theo dõi
                    </label>
                    <select
                      id="contact-watchlist-project"
                      value={selectedWatchlistProject.id}
                      onChange={(e) => setWatchlistProjectId(e.target.value)}
                      className="min-h-10 w-full rounded-[6px] border border-tlc-border bg-tlc-canvas px-3 py-2 text-xs font-medium leading-5 text-tlc-ink focus:border-tlc-pine focus:outline-none"
                    >
                      {watchlistProjects.map((project) => (
                        <option key={project.id} value={project.id}>
                          {project.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="lg:col-span-7">
                <ProjectWatchlistWidget
                  projectId={selectedWatchlistProject.id}
                  projectName={selectedWatchlistProject.name}
                  sourcePath="/contact"
                  mockConfig={mockConfig}
                  variant="card"
                />
              </div>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
